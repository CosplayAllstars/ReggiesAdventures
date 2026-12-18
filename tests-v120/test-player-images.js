// Node test for the Reggie Inky 1.2.0 player: image resolution and
// panel mode scrolling.
// Usage: node test-player-images.js
// Loads the real plugin player (js/reggie-inky.js) against a minimal DOM
// stub and a tiny compiled Ink story with two IMAGE tags. Checks that a
// filename present in config.imageMap uses the mapped (Media Library)
// URL, and one absent from the map falls back to the plugin images folder.
// A third scenario builds the panel mode markup and checks the player
// scrolls its own scroll region and still plays to the end.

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
    }
    scrollTo(opts) {
        this.scrollToArgs = opts;
        if (opts && typeof opts.top === 'number') { this.scrollTop = opts.top; }
    }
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
    scrollIntoView() {}
}

function buildRoot(config) {
    const root = new El('div');
    root.className = 'reggie-inky';
    root.setAttribute('data-reggie-inky-config', JSON.stringify(config));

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
    root.appendChild(story);
    root.appendChild(choices);
    return root;
}

// Panel mode root: as the PHP renders it with panel="600", the story and
// choices are wrapped in a .reggie-inky-scroll region and the toolbar
// sits outside it.
function buildPanelRoot(config) {
    const root = buildRoot(config);
    root.className = 'reggie-inky reggie-inky-panel';
    const story = root.querySelector('.reggie-inky-story');
    const choices = root.querySelector('.reggie-inky-choices');
    // Detach story and choices from the root and re-wrap them.
    root.children = root.children.filter((c) => c !== story && c !== choices);
    const scroll = new El('div');
    scroll.className = 'reggie-inky-scroll';
    scroll.scrollHeight = 1234;
    scroll.appendChild(story);
    scroll.appendChild(choices);
    root.appendChild(scroll);
    return root;
}

function findImages(el, out) {
    out = out || [];
    el.children.forEach(function (c) {
        if (c.tagName === 'IMG') { out.push(c); }
        findImages(c, out);
    });
    return out;
}

// ------------------------------------------------------------ the story
const inkSource = [
    '# IMAGE: images/mapped_pic.jpg',
    'First paragraph.',
    '# IMAGE: images/plain_pic.jpg',
    'Second paragraph.',
    '* [Finish the tale]',
    '- Done.',
    '-> END',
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

async function runScenario(label, imageMap, saveKey, panel) {
    const config = {
        storyUrl: 'story.json',
        imagesUrl: 'https://example.test/plugin/images/',
        imageMap: imageMap,
        storyVersion: '13',
        saveKey: saveKey,
        nextUrl: '',
        nextTitle: ''
    };
    const root = panel ? buildPanelRoot(config) : buildRoot(config);
    global.document = {
        readyState: 'complete',
        createElement: (t) => new El(t),
        querySelectorAll: () => [root],
        addEventListener: () => {}
    };
    (0, eval)(playerCode);
    await new Promise((r) => setTimeout(r, 60));

    const storyEl = root.querySelector('.reggie-inky-story');
    const choicesEl = root.querySelector('.reggie-inky-choices');
    const imgs = findImages(storyEl);
    check(label + ': two images rendered', imgs.length === 2);
    return { root, storyEl, choicesEl, imgs };
}

(async function main() {
    // Scenario 1: one image mapped, one not.
    const s1 = await runScenario('mapped', { 'mapped_pic.jpg': 'https://example.test/uploads/mapped-large.jpg' }, 'test-save-1');
    check('mapped: first image uses the Media Library URL',
        s1.imgs[0] && s1.imgs[0].src === 'https://example.test/uploads/mapped-large.jpg');
    check('mapped: second image falls back to the plugin images folder',
        s1.imgs[1] && s1.imgs[1].src === 'https://example.test/plugin/images/plain_pic.jpg');

    // The story still plays to its end and offers the choice.
    const btn = s1.choicesEl.children[0];
    check('mapped: the choice button is offered', !!btn && btn.tagName === 'BUTTON');
    if (btn) {
        btn.click();
        const end = s1.choicesEl.children[0];
        check('mapped: story reaches its end message',
            !!end && (end.className || '').indexOf('reggie-inky-end') >= 0);
    }

    // Scenario 2: no mapping at all, both images use the folder.
    const s2 = await runScenario('unmapped', {}, 'test-save-2');
    check('unmapped: first image uses the plugin images folder',
        s2.imgs[0] && s2.imgs[0].src === 'https://example.test/plugin/images/mapped_pic.jpg');
    check('unmapped: second image uses the plugin images folder',
        s2.imgs[1] && s2.imgs[1].src === 'https://example.test/plugin/images/plain_pic.jpg');

    // Scenario 3: panel mode. The story still opens and plays, and the
    // player scrolls the panel region itself to the latest passage.
    const s3 = await runScenario('panel', {}, 'test-save-3', true);
    const scrollEl = s3.root.querySelector('.reggie-inky-scroll');
    check('panel: scroll region exists', !!scrollEl);
    check('panel: toolbar is outside the scroll region',
        !!s3.root.querySelector('.reggie-inky-toolbar') &&
        scrollEl.querySelector('.reggie-inky-toolbar') === null);
    check('panel: story opens inside the scroll region', s3.imgs.length === 2);
    check('panel: player scrolled the region to its end',
        !!scrollEl && scrollEl.scrollToArgs && scrollEl.scrollToArgs.top === 1234);
    const pbtn = s3.choicesEl.children[0];
    check('panel: the choice button is offered', !!pbtn && pbtn.tagName === 'BUTTON');
    if (pbtn) {
        pbtn.click();
        const pend = s3.choicesEl.children[0];
        check('panel: story reaches its end message',
            !!pend && (pend.className || '').indexOf('reggie-inky-end') >= 0);
    }

    console.log('\n' + (failures ? failures + ' FAILURES' : 'ALL NODE PLAYER CHECKS PASSED'));
    process.exit(failures ? 1 : 0);
})().catch(function (e) {
    console.error('ERROR: ' + (e && e.stack || e));
    process.exit(1);
});
