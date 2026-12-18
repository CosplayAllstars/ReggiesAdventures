/*
 * Reggie Inky player.
 *
 * Loads the compiled Ink story (story.json) shipped with the plugin and
 * plays it in the page using the inkjs runtime. No iframe.
 *
 * Story image tags look like:  # IMAGE: images/clawsworth_fountain.jpg
 * They are resolved by filename, in this order: an image assigned to the
 * story in the Reggie Inky admin page (config.imageMap, from the Media
 * Library), then the file of the same name in the plugin images folder.
 * The filename is what gets stored in the saved game history, and the
 * URL is worked out each time the image is shown, so if an assignment
 * changes between visits, a resumed game shows the current image
 * rather than the one that was in force when the passage was first
 * reached.
 *
 * Save and resume use localStorage: the Ink state plus the paragraphs shown
 * so far, so a returning player can pick up where they left off. The save
 * key comes from the PHP config and includes the story filename, so each
 * adventure on a site has its own save slot.
 *
 * If the shortcode was given a next_url, a "next adventure" link is shown
 * when the story ends, so one adventure can lead into the next.
 *
 * If the shortcode was given a panel height, the story and choices sit
 * in a .reggie-inky-scroll region that scrolls internally, under a
 * toolbar that stays outside it. In that mode the player scrolls that
 * region, not the page, to keep the latest passage in view.
 *
 * Stage mode (shortcode mode="stage", marked by data-mode="stage" on
 * the player root) is the third presentation. Only the latest segment,
 * the lines and choices produced by the most recent continue step, is
 * shown: choosing fades the old segment out and the new one in, like
 * polished Ink apps, instead of the transcript growing down the page.
 * The full history is still collected and saved exactly as in the
 * other modes, so a saved game can be resumed in any presentation.
 * Panel mode wins over stage mode: the PHP never marks a panel player
 * as a stage player, and the scroll region check in the constructor
 * is a second guard.
 *
 * In stage mode the text of a segment is revealed typewriter style,
 * character by character, at a pace the reader picks with the Text
 * speed control in the toolbar (Instant, Steady or Brisk). The choice
 * is kept in localStorage under one player wide key, so it follows
 * the reader across stories. Images appear with the segment at once;
 * only the text types. The segment's choices are shown when the
 * reveal finishes, and clicking the story area finishes it at once.
 * A reader whose device prefers reduced motion gets Instant and no
 * fade unless they have explicitly chosen a speed themselves.
 */
(function () {
    'use strict';

    function parseImageTag(tag) {
        var m = tag.match(/^\s*IMAGE:\s*(\S+)\s*$/i);
        if (!m) { return null; }
        var parts = m[1].split('/');
        return parts[parts.length - 1];
    }

    function parseClassTag(tag) {
        var m = tag.match(/^\s*CLASS:\s*(\S+)\s*$/i);
        return m ? m[1] : null;
    }

    function hasClass(el, cls) {
        return (' ' + (el.className || '') + ' ').indexOf(' ' + cls + ' ') !== -1;
    }

    function addClass(el, cls) {
        if (!hasClass(el, cls)) {
            el.className = (el.className ? el.className + ' ' : '') + cls;
        }
    }

    function removeClass(el, cls) {
        el.className = (el.className || '').split(/\s+/).filter(function (c) {
            return c !== '' && c !== cls;
        }).join(' ');
    }

    function Player(root) {
        this.root = root;
        this.config = JSON.parse(root.getAttribute('data-reggie-inky-config') || '{}');
        this.storyEl = root.querySelector('.reggie-inky-story');
        this.choicesEl = root.querySelector('.reggie-inky-choices');
        this.scrollEl = root.querySelector('.reggie-inky-scroll');
        this.restartBtn = root.querySelector('.reggie-inky-restart');
        this.statusEl = root.querySelector('.reggie-inky-status');
        this.story = null;
        this.history = []; // [{type:'text'|'image', text:..., cls:..., img:...}]
        // Index into history where the current segment starts. Only
        // used for display in stage mode; the history itself is the
        // same in every mode.
        this.segmentStart = 0;
        this.transitioning = false;
        // Stage mode never applies to a panel player: a scroll region
        // means panel mode, whatever the root claims.
        this.stageMode = root.getAttribute('data-mode') === 'stage' && !this.scrollEl;

        // Typewriter state, stage mode only. typeItems holds the
        // current segment's text elements with their full text, in
        // order; reveal is the running stepper, if any.
        this.typeItems = [];
        this.reveal = null;
        this.awaitingChoices = false;
        this.speedSelect = root.querySelector('.reggie-inky-speed-select');
        this.speedSetting = this.readSpeedSetting();

        var self = this;
        this.restartBtn.addEventListener('click', function () { self.restart(); });
        if (this.stageMode && this.speedSelect) {
            this.speedSelect.value = this.speedSetting;
            this.speedSelect.addEventListener('change', function () {
                self.storeSpeedSetting(self.speedSelect.value);
            });
        }
        if (this.stageMode) {
            // A click or tap on the story area completes the reveal.
            this.storyEl.addEventListener('click', function () { self.completeReveal(); });
        }
    }

    // The reader's text speed: their stored choice if they have made
    // one, otherwise Steady, or Instant when their device prefers
    // reduced motion. One key for the whole player, not per story.
    Player.prototype.readSpeedSetting = function () {
        var stored = null;
        try { stored = localStorage.getItem('reggie-inky-text-speed'); } catch (e) { /* ignore */ }
        if (stored === 'instant' || stored === 'steady' || stored === 'brisk') {
            return stored;
        }
        return this.reducedMotion() ? 'instant' : 'steady';
    };

    Player.prototype.storeSpeedSetting = function (value) {
        if (value !== 'instant' && value !== 'steady' && value !== 'brisk') { return; }
        // Applies from the next segment: a reveal already running
        // keeps the pace it started with.
        this.speedSetting = value;
        try { localStorage.setItem('reggie-inky-text-speed', value); } catch (e) { /* ignore */ }
    };

    Player.prototype.setStatus = function (msg) {
        this.statusEl.textContent = msg || '';
    };

    Player.prototype.load = function () {
        var self = this;
        fetch(this.config.storyUrl, { credentials: 'same-origin' })
            .then(function (r) {
                if (!r.ok) { throw new Error('HTTP ' + r.status); }
                return r.json();
            })
            .then(function (json) {
                self.storyJson = json;
                self.start();
            })
            .catch(function (err) {
                self.storyEl.innerHTML = '';
                var p = document.createElement('p');
                p.className = 'reggie-inky-error';
                p.textContent = 'Sorry, the adventure could not be loaded (' + err.message + '). Please try refreshing the page.';
                self.storyEl.appendChild(p);
            });
    };

    Player.prototype.start = function () {
        this.storyEl.innerHTML = '';
        this.history = [];
        this.story = new inkjs.Story(this.storyJson);

        var saved = this.readSave();
        if (saved) {
            this.showResumeChoice(saved);
        } else {
            this.restartBtn.hidden = false;
            this.advance();
        }
    };

    Player.prototype.showResumeChoice = function (saved) {
        var self = this;
        this.choicesEl.innerHTML = '';
        var intro = document.createElement('p');
        intro.textContent = 'You have an adventure in progress on this device.';
        this.storyEl.appendChild(intro);

        var cont = document.createElement('button');
        cont.type = 'button';
        cont.className = 'reggie-inky-choice';
        cont.textContent = 'Continue where I left off';
        cont.addEventListener('click', function () { self.resume(saved); });

        var fresh = document.createElement('button');
        fresh.type = 'button';
        fresh.className = 'reggie-inky-choice';
        fresh.textContent = 'Start again from the beginning';
        fresh.addEventListener('click', function () { self.restart(); });

        this.choicesEl.appendChild(cont);
        this.choicesEl.appendChild(fresh);
    };

    Player.prototype.resume = function (saved) {
        this.storyEl.innerHTML = '';
        this.choicesEl.innerHTML = '';
        this.history = saved.history || [];
        try {
            this.story.state.LoadJson(saved.state);
        } catch (e) {
            this.restart();
            return;
        }
        if (this.stageMode) {
            // Show only the last segment. Saves written by this player
            // carry the segment start; saves from an older player (or
            // from flow or panel mode) do not, so work it out from the
            // last chosen choice recorded in the history.
            if (typeof saved.segmentStart === 'number' && saved.segmentStart >= 0
                && saved.segmentStart <= this.history.length) {
                this.segmentStart = saved.segmentStart;
            } else {
                this.segmentStart = this.deriveSegmentStart(this.history);
            }
            this.renderStage();
        } else {
            this.history.forEach(this.renderEntry, this);
        }
        this.restartBtn.hidden = false;
        this.setStatus('Welcome back. Your adventure has been restored.');
        if (this.stageMode) {
            // The restored segment types in at the reader's speed;
            // its choices appear when the reveal finishes.
            this.scrollToEnd();
            this.beginReveal();
        } else {
            this.renderChoices();
            this.scrollToEnd();
        }
    };

    // The current segment of a history is everything after the most
    // recent "chosen" entry (the line recorded when a choice button
    // was clicked). Before any choice, the whole history is the
    // opening segment.
    Player.prototype.deriveSegmentStart = function (history) {
        for (var i = history.length - 1; i >= 0; i--) {
            if (history[i].type === 'text' && history[i].cls === 'chosen') {
                return i + 1;
            }
        }
        return 0;
    };

    Player.prototype.reducedMotion = function () {
        try {
            return typeof window !== 'undefined' && !!window.matchMedia
                && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        } catch (e) {
            return false;
        }
    };

    Player.prototype.restart = function () {
        this.cancelReveal();
        this.awaitingChoices = false;
        this.clearSave();
        this.storyEl.innerHTML = '';
        this.choicesEl.innerHTML = '';
        this.history = [];
        this.story = new inkjs.Story(this.storyJson);
        this.restartBtn.hidden = false;
        this.setStatus('');
        this.advance();
    };

    // Print everything the story can say, then show the choices.
    Player.prototype.advance = function () {
        // Everything the story says from here to the next choices is
        // one segment. In stage mode only this segment stays on show.
        this.segmentStart = this.history.length;
        while (this.story.canContinue) {
            var text = this.story.Continue();
            var tags = this.story.currentTags || [];
            var cls = null;
            for (var i = 0; i < tags.length; i++) {
                var img = parseImageTag(tags[i]);
                if (img) {
                    this.addEntry({ type: 'image', img: img, alt: '' });
                }
                var c = parseClassTag(tags[i]);
                if (c) { cls = c; }
            }
            if (text.trim() !== '') {
                this.addEntry({ type: 'text', text: text.trim(), cls: cls });
            }
        }
        if (this.stageMode) {
            this.renderStage();
            this.save();
            this.scrollToEnd();
            // The choices are shown by the reveal, once the segment
            // has typed in (or at once, at the Instant speed).
            this.beginReveal();
            return;
        }
        this.renderChoices();
        this.save();
        this.scrollToEnd();
    };

    // Stage mode display: clear the stage and show only the entries of
    // the current segment. The full history stays in this.history and
    // in the saved game, untouched. Images are rendered in full at
    // once; text entries start empty and are filled in by the
    // typewriter reveal, in order.
    Player.prototype.renderStage = function () {
        this.storyEl.innerHTML = '';
        this.typeItems = [];
        for (var i = this.segmentStart; i < this.history.length; i++) {
            var entry = this.history[i];
            if (entry.type === 'text') {
                var p = document.createElement('p');
                p.className = 'reggie-inky-text' + (entry.cls ? ' reggie-inky-' + entry.cls : '');
                p.textContent = '';
                this.storyEl.appendChild(p);
                this.typeItems.push({ el: p, text: entry.text });
            } else {
                this.renderEntry(entry);
            }
        }
    };

    // Start revealing the current segment's text, character by
    // character within each paragraph, in order, at the reader's
    // chosen speed. Steady types a character about every 25ms and
    // Brisk about every 10ms, but no segment takes longer than about
    // six seconds: a long segment reveals several characters per step
    // instead. Instant, and a segment with no text, complete at once.
    Player.prototype.beginReveal = function () {
        this.cancelReveal();
        this.awaitingChoices = true;
        var total = 0;
        for (var i = 0; i < this.typeItems.length; i++) {
            total += this.typeItems[i].text.length;
        }
        if (this.speedSetting === 'instant' || total === 0) {
            this.completeReveal();
            return;
        }
        var base = this.speedSetting === 'brisk' ? 10 : 25;
        var maxSteps = Math.floor(6000 / base);
        var perStep = Math.max(1, Math.ceil(total / maxSteps));
        var self = this;
        this.reveal = { index: 0, pos: 0, perStep: perStep, timer: null };
        this.reveal.timer = setInterval(function () { self.revealStep(); }, base);
    };

    Player.prototype.revealStep = function () {
        var r = this.reveal;
        if (!r) { return; }
        var n = r.perStep;
        while (n > 0 && r.index < this.typeItems.length) {
            var item = this.typeItems[r.index];
            var take = Math.min(n, item.text.length - r.pos);
            r.pos += take;
            n -= take;
            item.el.textContent = item.text.substring(0, r.pos);
            if (r.pos >= item.text.length) {
                r.index++;
                r.pos = 0;
            }
        }
        if (r.index >= this.typeItems.length) {
            this.completeReveal();
        }
    };

    // Finish the current segment's reveal at once and show its
    // choices. Called when the typing runs its course, when the
    // speed is Instant, and when the reader clicks the story area
    // mid reveal. Does nothing when no segment is waiting.
    Player.prototype.completeReveal = function () {
        if (!this.awaitingChoices) { return; }
        this.cancelReveal();
        for (var i = 0; i < this.typeItems.length; i++) {
            this.typeItems[i].el.textContent = this.typeItems[i].text;
        }
        this.awaitingChoices = false;
        this.renderChoices();
    };

    Player.prototype.cancelReveal = function () {
        if (this.reveal && this.reveal.timer !== null) {
            clearInterval(this.reveal.timer);
        }
        this.reveal = null;
    };

    // The URL for a history image entry, worked out at show time from
    // the current config: the admin assigned image for that filename if
    // there is one, otherwise the plugin images folder file. Entries
    // saved by an older player carry a ready made src instead of a
    // filename; those are used as they are.
    Player.prototype.imageSrc = function (entry) {
        if (entry.img) {
            return (this.config.imageMap && this.config.imageMap[entry.img])
                || (this.config.imagesUrl + entry.img);
        }
        return entry.src || '';
    };

    Player.prototype.addEntry = function (entry) {
        // Avoid showing the same image twice in a row (the story repeats
        // divider and location images on revisits).
        var last = this.history[this.history.length - 1];
        if (entry.type === 'image' && last && last.type === 'image'
            && this.imageSrc(entry) === this.imageSrc(last)) {
            return;
        }
        this.history.push(entry);
        // In stage mode the entry is rendered by renderStage once the
        // whole segment has been collected, so the swap happens in one
        // go at the end of the fade out.
        if (!this.stageMode) {
            this.renderEntry(entry);
        }
    };

    Player.prototype.renderEntry = function (entry) {
        if (entry.type === 'image') {
            var img = document.createElement('img');
            img.className = 'reggie-inky-image';
            img.src = this.imageSrc(entry);
            img.alt = entry.alt || '';
            img.loading = 'lazy';
            // A missing image should never break the story.
            img.addEventListener('error', function () { img.remove(); });
            this.storyEl.appendChild(img);
        } else {
            var p = document.createElement('p');
            p.className = 'reggie-inky-text' + (entry.cls ? ' reggie-inky-' + entry.cls : '');
            p.textContent = entry.text;
            this.storyEl.appendChild(p);
        }
    };

    Player.prototype.renderChoices = function () {
        var self = this;
        this.choicesEl.innerHTML = '';
        var choices = this.story.currentChoices;
        if (choices.length === 0) {
            var end = document.createElement('p');
            end.className = 'reggie-inky-end';
            end.textContent = 'The adventure has ended. Use "Restart the adventure" above to play again.';
            this.choicesEl.appendChild(end);
            if (this.config.nextUrl) {
                var next = document.createElement('a');
                next.className = 'reggie-inky-choice reggie-inky-next';
                next.href = this.config.nextUrl;
                next.textContent = this.config.nextTitle || 'Continue to the next adventure';
                this.choicesEl.appendChild(next);
            }
            this.clearSave();
            return;
        }
        choices.forEach(function (choice, index) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'reggie-inky-choice';
            btn.textContent = choice.text;
            btn.addEventListener('click', function () {
                self.choose(index, choice.text);
            });
            self.choicesEl.appendChild(btn);
        });
    };

    // Follow a choice. In stage mode the old segment fades out first
    // (unless the visitor prefers reduced motion, in which case the
    // swap is instant), then the story advances and the new segment
    // fades in. In the other modes the story simply advances, as
    // before. The chosen line is recorded in the history in every
    // mode, so saved games stay identical across presentations.
    Player.prototype.choose = function (index, choiceText) {
        var self = this;
        if (this.transitioning) { return; }
        var storyAtClick = this.story;
        var proceed = function () {
            self.transitioning = false;
            removeClass(self.root, 'reggie-inky-stage-fading');
            // The player may have been restarted while the fade was
            // running; a choice made against the old story must not
            // be applied to the new one.
            if (self.story !== storyAtClick) { return; }
            self.addEntry({ type: 'text', text: choiceText, cls: 'chosen' });
            self.story.ChooseChoiceIndex(index);
            self.advance();
        };
        if (this.stageMode && !this.reducedMotion()) {
            this.transitioning = true;
            addClass(this.root, 'reggie-inky-stage-fading');
            // A whisker longer than the 250ms CSS fade, so the old
            // segment has fully faded before the content swaps.
            setTimeout(proceed, 260);
        } else {
            proceed();
        }
    };

    Player.prototype.scrollToEnd = function () {
        // Stage mode: there is no growing transcript to chase, so
        // bring the whole player, toolbar included, back to the top
        // of the viewport and let the reader start the new segment
        // from its first line.
        if (this.stageMode) {
            if (this.root.scrollIntoView) {
                this.root.scrollIntoView({
                    block: 'start',
                    behavior: this.reducedMotion() ? 'auto' : 'smooth'
                });
            }
            return;
        }
        // Panel mode: scroll the player's own region, so the page
        // itself does not jump and the latest passage stays in view
        // inside the panel.
        if (this.scrollEl) {
            if (this.scrollEl.scrollTo) {
                this.scrollEl.scrollTo({ top: this.scrollEl.scrollHeight, behavior: 'smooth' });
            } else {
                this.scrollEl.scrollTop = this.scrollEl.scrollHeight;
            }
            return;
        }
        var last = this.choicesEl.firstElementChild || this.storyEl.lastElementChild;
        if (last && last.scrollIntoView) {
            last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    };

    Player.prototype.save = function () {
        if (!this.story || this.story.currentChoices.length === 0) { return; }
        try {
            localStorage.setItem(this.config.saveKey, JSON.stringify({
                state: this.story.state.ToJson(),
                history: this.history,
                segmentStart: this.segmentStart,
                savedAt: new Date().toISOString()
            }));
        } catch (e) {
            // Storage full or unavailable: the game still works, it just
            // cannot be resumed. Nothing to tell the player.
        }
    };

    Player.prototype.readSave = function () {
        try {
            var raw = localStorage.getItem(this.config.saveKey);
            if (!raw) { return null; }
            var saved = JSON.parse(raw);
            if (!saved || !saved.state || !saved.history || saved.history.length === 0) {
                return null;
            }
            return saved;
        } catch (e) {
            return null;
        }
    };

    Player.prototype.clearSave = function () {
        try { localStorage.removeItem(this.config.saveKey); } catch (e) { /* ignore */ }
    };

    function init() {
        var roots = document.querySelectorAll('[data-reggie-inky-config]');
        roots.forEach(function (root) {
            if (root.getAttribute('data-reggie-inky-started')) { return; }
            root.setAttribute('data-reggie-inky-started', '1');
            new Player(root).load();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
