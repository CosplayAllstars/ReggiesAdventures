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

        var self = this;
        this.restartBtn.addEventListener('click', function () { self.restart(); });
    }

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
        this.history.forEach(this.renderEntry, this);
        try {
            this.story.state.LoadJson(saved.state);
        } catch (e) {
            this.restart();
            return;
        }
        this.restartBtn.hidden = false;
        this.setStatus('Welcome back. Your adventure has been restored.');
        this.renderChoices();
        this.scrollToEnd();
    };

    Player.prototype.restart = function () {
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
        this.renderChoices();
        this.save();
        this.scrollToEnd();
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
        this.renderEntry(entry);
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
                self.addEntry({ type: 'text', text: choice.text, cls: 'chosen' });
                self.story.ChooseChoiceIndex(index);
                self.advance();
            });
            self.choicesEl.appendChild(btn);
        });
    };

    Player.prototype.scrollToEnd = function () {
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
