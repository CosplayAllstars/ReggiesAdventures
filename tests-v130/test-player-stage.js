// Node test for the Reggie Inky 1.3.0 player: stage mode.
// Usage: node test-player-stage.js
// Loads the real plugin player (js/reggie-inky.js) against a minimal DOM
// stub and a small compiled Ink story with three passages per route and
// an ending. Checks that stage mode shows only the latest segment while
// the saved history keeps everything, that resume and restart behave,
// that the fade path defers the swap, and that flow and panel modes
// still behave as before.

const fs = require('fs');
const path = require('path');

const INKJS_DIR = '/home/hatch/workspace/reggie-raptor-audit/inky-review/node_modules/inkjs';
const { Compiler } = require(path.join(INKJS_DIR, 'dist', 'ink-full.js'));
const inkjsPkg = require(path.join(INKJS_DIR, 'dist', 'ink.js'));

const PLUGIN = path.join(__dirname, '..', 'plugin', 'reggie-inky');
const playerCode = fs.readFileSync(path.join(PLUGIN, 'js', 'reggie-inky.js'), 'utf8');

let failures = 0;
function check(label, cond) {
    console.log((cond ? 'PASS' : 'FAIL') + ': ' + label);
    if (!cond) { failures++; }
}

// ------------------------------------------------------------ DOM stub
class El {
    constructor(tag) {
        this.tagName = String(tag).toUpperCase();
        this.children = [];
        this.className = '';
        this.textContent = '';
        this.hidden = false;
        this.attrs = {};
        this.listeners = {};
        this.parent = null;
        this._html = '';
        this.scrollTop = 0;
        this.scrollHeight = 0;
        this.scrollToArgs = null;
        this.scrollIntoViewArgs = null;
    }
    scrollTo(opts) {
        this.scrollToArgs = opts;
        if (opts && typeof opts.top === 'number') { this.scrollTop = opts.top; }
    }
    scrollIntoView(opts) { this.scrollIntoViewArgs = opts || {}; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); }
    click() { (this.listeners.click || []).slice().forEach(function (f) { f(); }); }
    appendChild(c) { c.parent = this; this.children.push(c); return c; }
    remove() {
        if (this.parent) {
            const i = this.parent.children.indexOf(this);
            if (i >= 0) { this.parent.children.splice(i, 1); }
        }
    }
    set innerHTML(v) { this._html = v; if (v === '') { this.children = []; } }
    get innerHTML() { return this._html; }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; }
    querySelector(sel) {
        const cls = sel.replace(/^\./, '');
        const walk = (el) => {
            for (const c of el.children) {
                if ((c.className || '').split(' ').indexOf(cls) >= 0) { return c; }
                const r = walk(c);
                if (r) { return r; }
            }
            return null;
        };
        return walk(this);
    }
}

function buildRoot(config, mode) {
    const root = new El('div');
    root.className = 'reggie-inky';
    root.setAttribute('data-reggie-inky-config', JSON.stringify(config));
    if (mode === 'stage') {
        root.className = 'reggie-inky reggie-inky-mode-stage';
        root.setAttribute('data-mode', 'stage');
    }

    const toolbar = new El('div');
    toolbar.className = 'reggie-inky-toolbar';
    const restart = new El('button');
    restart.className = 'reggie-inky-restart';
    restart.hidden = true;
    const status = new El('span');
    status.className = 'reggie-inky-status';
    toolbar.appendChild(restart);
    toolbar.appendChild(status);

    const story = new El('div');
    story.className = 'reggie-inky-story';
    const choices = new El('div');
    choices.className = 'reggie-inky-choices';

    root.appendChild(toolbar);
    if (mode === 'panel') {
        root.className = 'reggie-inky reggie-inky-panel';
        const scroll = new El('div');
        scroll.className = 'reggie-inky-scroll';
        scroll.scrollHeight = 1234;
        scroll.appendChild(story);
        scroll.appendChild(choices);
        root.appendChild(scroll);
    } else {
        root.appendChild(story);
        root.appendChild(choices);
    }
    return root;
}

function storyText(storyEl) {
    return storyEl.children.map(function (c) { return c.textContent || ''; }).join('\n');
}

function findImages(el, out) {
    out = out || [];
    el.children.forEach(function (c) {
        if (c.tagName === 'IMG') { out.push(c); }
        findImages(c, out);
    });
    return out;
}

function findButton(choicesEl, text) {
    return choicesEl.children.find(function (c) {
        return c.tagName === 'BUTTON' && c.textContent === text;
    }) || null;
}

// ------------------------------------------------------------ the story
const inkSource = [
    '# IMAGE: images/hall.jpg',
    'Opening passage one.',
    'Opening passage two.',
    '* [Go left]',
    '  # IMAGE: images/left.jpg',
    '  Left passage text.',
    '  ** [Push the door]',
    '  Door passage text.',
    '  -> END',
    '* [Go right]',
    '  Right passage text.',
    '  ** [Knock twice]',
    '  Knock passage text.',
    '  -> END',
    ''
].join('\n');

const compiled = new Compiler(inkSource).Compile().ToJson();
const storyJson = JSON.parse(compiled);

const store = {};
global.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
};
global.inkjs = inkjsPkg;
global.fetch = () => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(storyJson)
});

// Reduced motion flag the player's matchMedia stub reports. Stage
// scenarios run with it on (instant swap) except the fade scenario.
let reducedMotion = true;
global.window = {
    matchMedia: function () { return { matches: reducedMotion }; }
};

async function runVisit(label, saveKey, mode, extra) {
    const config = Object.assign({
        storyUrl: 'story.json',
        imagesUrl: 'https://example.test/plugin/images/',
        imageMap: {},
        storyVersion: '13',
        saveKey: saveKey,
        nextUrl: '',
        nextTitle: ''
    }, extra || {});
    const root = buildRoot(config, mode);
    global.document = {
        readyState: 'complete',
        createElement: (t) => new El(t),
        querySelectorAll: () => [root],
        addEventListener: () => {}
    };
    (0, eval)(playerCode);
    await new Promise((r) => setTimeout(r, 60));
    return {
        root: root,
        storyEl: root.querySelector('.reggie-inky-story'),
        choicesEl: root.querySelector('.reggie-inky-choices'),
        statusEl: root.querySelector('.reggie-inky-status'),
        restartBtn: root.querySelector('.reggie-inky-restart')
    };
}

(async function main() {
    // ------------------------------------------------ stage: playthrough
    reducedMotion = true;
    const s1 = await runVisit('stage', 'stage-save-1', 'stage', {
        nextUrl: 'https://example.test/next-adventure/',
        nextTitle: 'Onward to the next adventure'
    });
    check('stage: fresh start shows the opening passage',
        storyText(s1.storyEl).indexOf('Opening passage one.') >= 0
        && storyText(s1.storyEl).indexOf('Opening passage two.') >= 0);
    check('stage: fresh start shows the opening image',
        findImages(s1.storyEl).length === 1
        && findImages(s1.storyEl)[0].src === 'https://example.test/plugin/images/hall.jpg');
    check('stage: opening choices are offered',
        !!findButton(s1.choicesEl, 'Go left') && !!findButton(s1.choicesEl, 'Go right'));

    findButton(s1.choicesEl, 'Go left').click();
    await new Promise((r) => setTimeout(r, 10));
    check('stage: after a choice only the new segment is on show',
        storyText(s1.storyEl).indexOf('Left passage text.') >= 0);
    check('stage: the earlier passage is gone from the display',
        storyText(s1.storyEl).indexOf('Opening passage one.') === -1);
    check('stage: the new segment image replaced the old one',
        findImages(s1.storyEl).length === 1
        && findImages(s1.storyEl)[0].src === 'https://example.test/plugin/images/left.jpg');
    check('stage: the player scrolled itself back into view',
        !!s1.root.scrollIntoViewArgs && s1.root.scrollIntoViewArgs.block === 'start');

    const saved1 = JSON.parse(store['stage-save-1']);
    const savedTexts = saved1.history.map(function (e) { return e.text || ''; }).join('\n');
    check('stage: the saved history still holds the earlier passage',
        savedTexts.indexOf('Opening passage one.') >= 0);
    check('stage: the saved history records the chosen line',
        saved1.history.some(function (e) { return e.cls === 'chosen' && e.text === 'Go left'; }));
    check('stage: the save records where the current segment starts',
        typeof saved1.segmentStart === 'number'
        && saved1.history[saved1.segmentStart]
        && saved1.history[saved1.segmentStart].type === 'image');

    findButton(s1.choicesEl, 'Push the door').click();
    await new Promise((r) => setTimeout(r, 10));
    check('stage: the ending segment is shown on its own',
        storyText(s1.storyEl).indexOf('Door passage text.') >= 0
        && storyText(s1.storyEl).indexOf('Left passage text.') === -1);
    const endEl = s1.choicesEl.children[0];
    check('stage: the end message is shown at the ending',
        !!endEl && (endEl.className || '').indexOf('reggie-inky-end') >= 0);
    const nextLink = s1.choicesEl.children.find(function (c) { return c.tagName === 'A'; });
    check('stage: the next adventure link is shown at the ending',
        !!nextLink && nextLink.href === 'https://example.test/next-adventure/');

    // ------------------------------------------------ stage: restart
    s1.restartBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    check('stage: restart returns to the opening segment only',
        storyText(s1.storyEl).indexOf('Opening passage one.') >= 0
        && storyText(s1.storyEl).indexOf('Door passage text.') === -1
        && !!findButton(s1.choicesEl, 'Go left'));

    // ------------------------------------------------ stage: resume
    const r1 = await runVisit('stage-resume-1', 'stage-save-2', 'stage');
    findButton(r1.choicesEl, 'Go right').click();
    await new Promise((r) => setTimeout(r, 10));
    check('stage-resume: setup visit reached the right passage',
        storyText(r1.storyEl).indexOf('Right passage text.') >= 0);

    const r2 = await runVisit('stage-resume-2', 'stage-save-2', 'stage');
    const cont = findButton(r2.choicesEl, 'Continue where I left off');
    check('stage-resume: the Continue offer is shown', !!cont);
    cont.click();
    await new Promise((r) => setTimeout(r, 10));
    check('stage-resume: only the last segment is shown after resume',
        storyText(r2.storyEl).indexOf('Right passage text.') >= 0
        && storyText(r2.storyEl).indexOf('Opening passage one.') === -1);
    check('stage-resume: the Welcome back banner is shown',
        r2.statusEl.textContent.indexOf('Welcome back') >= 0);
    check('stage-resume: the restored choices are offered',
        !!findButton(r2.choicesEl, 'Knock twice'));

    // --------------------------------------- cross-mode save: flow save,
    // segment start stripped (an older player's save), resumed on stage
    const f1 = await runVisit('flow-first', 'stage-save-3', 'flow');
    findButton(f1.choicesEl, 'Go right').click();
    await new Promise((r) => setTimeout(r, 10));
    const legacy = JSON.parse(store['stage-save-3']);
    delete legacy.segmentStart;
    store['stage-save-3'] = JSON.stringify(legacy);

    const r3 = await runVisit('stage-resume-legacy', 'stage-save-3', 'stage');
    const cont3 = findButton(r3.choicesEl, 'Continue where I left off');
    check('legacy-resume: the Continue offer is shown', !!cont3);
    cont3.click();
    await new Promise((r) => setTimeout(r, 10));
    check('legacy-resume: a save with no segment start still resumes to the last segment only',
        storyText(r3.storyEl).indexOf('Right passage text.') >= 0
        && storyText(r3.storyEl).indexOf('Opening passage one.') === -1);

    // ------------------------------------------------ stage: the fade
    // The speed is pinned to Instant for this scenario so the
    // typewriter reveal does not run alongside the fade checks (the
    // fade itself is governed by reduced motion, not by the speed).
    reducedMotion = false;
    store['reggie-inky-text-speed'] = 'instant';
    const fd = await runVisit('stage-fade', 'stage-save-4', 'stage');
    findButton(fd.choicesEl, 'Go left').click();
    check('fade: the old segment is still on show during the fade out',
        storyText(fd.storyEl).indexOf('Opening passage one.') >= 0);
    check('fade: the fading class is on the root during the fade out',
        (fd.root.className || '').indexOf('reggie-inky-stage-fading') >= 0);
    await new Promise((r) => setTimeout(r, 450));
    check('fade: the new segment is on show after the fade',
        storyText(fd.storyEl).indexOf('Left passage text.') >= 0
        && storyText(fd.storyEl).indexOf('Opening passage one.') === -1);
    check('fade: the fading class is removed after the swap',
        (fd.root.className || '').indexOf('reggie-inky-stage-fading') === -1);
    delete store['reggie-inky-text-speed'];
    reducedMotion = true;

    // ------------------------------------------------ flow regression
    const fl = await runVisit('flow', 'flow-save-1', 'flow');
    findButton(fl.choicesEl, 'Go left').click();
    await new Promise((r) => setTimeout(r, 10));
    check('flow: the transcript still appends (old and new passages both shown)',
        storyText(fl.storyEl).indexOf('Opening passage one.') >= 0
        && storyText(fl.storyEl).indexOf('Left passage text.') >= 0);

    // ------------------------------------------------ panel regression
    const pn = await runVisit('panel', 'panel-save-1', 'panel');
    const scrollEl = pn.root.querySelector('.reggie-inky-scroll');
    check('panel: the scroll region still exists', !!scrollEl);
    check('panel: the player still scrolls the region to its end',
        !!scrollEl && scrollEl.scrollToArgs && scrollEl.scrollToArgs.top === 1234);
    findButton(pn.choicesEl, 'Go left').click();
    await new Promise((r) => setTimeout(r, 10));
    check('panel: the transcript still appends inside the panel',
        storyText(pn.storyEl).indexOf('Opening passage one.') >= 0
        && storyText(pn.storyEl).indexOf('Left passage text.') >= 0);

    console.log('\n' + (failures ? failures + ' FAILURES' : 'ALL STAGE MODE CHECKS PASSED'));
    process.exit(failures ? 1 : 0);
})().catch(function (e) {
    console.error('ERROR: ' + (e && e.stack || e));
    process.exit(1);
});
