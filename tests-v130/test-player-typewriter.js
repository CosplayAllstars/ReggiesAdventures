// Node test for the Reggie Inky 1.3.0 stage mode typewriter reveal
// and Text speed control.
// Usage: node test-player-typewriter.js
// Loads the real plugin player (js/reggie-inky.js) against a minimal
// DOM stub. setInterval is stubbed, so the test drives the reveal
// stepper by hand and can watch it progress step by step. Checks:
// the reveal progresses and completes, choices wait for completion,
// a click on the story area completes instantly, the speed setting
// persists player wide, Instant renders at once, the six second cap
// accelerates long segments, reduced motion defaults to Instant, a
// resumed segment types, an ending types before its link appears,
// and a mid game speed change applies from the next segment.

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
        this.value = '';
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); }
    fire(ev) { (this.listeners[ev] || []).slice().forEach(function (f) { f(); }); }
    click() { this.fire('click'); }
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
    scrollIntoView() {}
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

function buildStageRoot(config) {
    const root = new El('div');
    root.className = 'reggie-inky reggie-inky-mode-stage';
    root.setAttribute('data-reggie-inky-config', JSON.stringify(config));
    root.setAttribute('data-mode', 'stage');

    const toolbar = new El('div');
    toolbar.className = 'reggie-inky-toolbar';
    const restart = new El('button');
    restart.className = 'reggie-inky-restart';
    restart.hidden = true;
    const speedLabel = new El('label');
    speedLabel.className = 'reggie-inky-speed';
    const speed = new El('select');
    speed.className = 'reggie-inky-speed-select';
    speedLabel.appendChild(speed);
    const status = new El('span');
    status.className = 'reggie-inky-status';
    toolbar.appendChild(restart);
    toolbar.appendChild(speedLabel);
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

function storyText(storyEl) {
    return storyEl.children.map(function (c) { return c.textContent || ''; }).join('\n');
}

function findButton(choicesEl, text) {
    return choicesEl.children.find(function (c) {
        return c.tagName === 'BUTTON' && c.textContent === text;
    }) || null;
}

// ------------------------------------------------------- interval stub
const intervals = new Map();
let nextIntervalId = 1;
let intervalsCreated = 0;
global.setInterval = function (fn, delay) {
    const id = nextIntervalId++;
    intervals.set(id, { fn: fn, delay: delay, active: true });
    intervalsCreated++;
    return id;
};
global.clearInterval = function (id) {
    const r = intervals.get(id);
    if (r) { r.active = false; }
};
function activeIntervals() {
    return Array.from(intervals.values()).filter(function (r) { return r.active; });
}
function driveIntervals(maxSteps) {
    let steps = 0;
    while (activeIntervals().length && steps < maxSteps) {
        activeIntervals().forEach(function (r) { if (r.active) { r.fn(); } });
        steps++;
    }
    return steps;
}
function clearAllIntervals() {
    intervals.forEach(function (r) { r.active = false; });
}

// ------------------------------------------------------------ the stories
const inkSource = [
    'Opening passage one.',
    'Opening passage two.',
    '* [Go left]',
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
const storyJson = JSON.parse(new Compiler(inkSource).Compile().ToJson());

const longText = 'abcdefghij'.repeat(100); // exactly 1000 characters
const longSource = [
    longText,
    '* [Finish]',
    '- Done.',
    '-> END',
    ''
].join('\n');
const longJson = JSON.parse(new Compiler(longSource).Compile().ToJson());

const store = {};
global.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
};
global.inkjs = inkjsPkg;
let currentJson = storyJson;
global.fetch = () => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(currentJson)
});

// Reduced motion is on for most scenarios: it skips the stage fade,
// and the stored speed (not the default) governs the typing.
let reducedMotion = true;
global.window = {
    matchMedia: function () { return { matches: reducedMotion }; }
};

async function runVisit(saveKey, extra, json) {
    currentJson = json || storyJson;
    const config = Object.assign({
        storyUrl: 'story.json',
        imagesUrl: 'https://example.test/plugin/images/',
        imageMap: {},
        storyVersion: '13',
        saveKey: saveKey,
        nextUrl: '',
        nextTitle: ''
    }, extra || {});
    const root = buildStageRoot(config);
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
        restartBtn: root.querySelector('.reggie-inky-restart'),
        speedSelect: root.querySelector('.reggie-inky-speed-select')
    };
}

(async function main() {
    // ------------------------------------------ steady reveal, step by step
    store['reggie-inky-text-speed'] = 'steady';
    reducedMotion = true;
    const t1 = await runVisit('tw-save-1');
    check('steady: the speed control shows the stored setting',
        t1.speedSelect.value === 'steady');
    check('steady: choices are absent while the reveal is running',
        t1.choicesEl.children.length === 0);
    check('steady: one interval is running at 25ms',
        activeIntervals().length === 1 && activeIntervals()[0].delay === 25);
    const fullOpening = 'Opening passage one.\nOpening passage two.';
    check('steady: the text starts unrevealed',
        storyText(t1.storyEl).length < fullOpening.length);
    driveIntervals(3);
    const partial = storyText(t1.storyEl).replace(/\n/g, '');
    check('steady: the reveal progresses character by character',
        partial.length > 0 && partial.length < fullOpening.replace(/\n/g, '').length
        && fullOpening.replace(/\n/g, '').indexOf(partial) === 0);
    check('steady: choices are still absent mid reveal',
        t1.choicesEl.children.length === 0);
    driveIntervals(1000);
    check('steady: the full segment is shown when the reveal completes',
        storyText(t1.storyEl) === fullOpening);
    check('steady: the choices appear on completion',
        !!findButton(t1.choicesEl, 'Go left') && !!findButton(t1.choicesEl, 'Go right'));
    check('steady: the interval stops on completion', activeIntervals().length === 0);

    // ------------------------------------------------------- click to complete
    const t2 = await runVisit('tw-save-2');
    check('click: the reveal is running before the click',
        activeIntervals().length === 1 && t2.choicesEl.children.length === 0);
    t2.storyEl.click();
    check('click: the full segment appears at once',
        storyText(t2.storyEl) === fullOpening);
    check('click: the choices appear after the click',
        !!findButton(t2.choicesEl, 'Go left'));
    check('click: the interval is cancelled', activeIntervals().length === 0);

    // ------------------------------------------------------------- instant
    store['reggie-inky-text-speed'] = 'instant';
    const createdBefore = intervalsCreated;
    const t3 = await runVisit('tw-save-3');
    check('instant: the full segment is shown immediately',
        storyText(t3.storyEl) === fullOpening);
    check('instant: the choices are shown immediately',
        !!findButton(t3.choicesEl, 'Go left'));
    check('instant: no interval is ever started', intervalsCreated === createdBefore);

    // ------------------------------------------- persistence and brisk pace
    const t4 = await runVisit('tw-save-4');
    t4.speedSelect.value = 'brisk';
    t4.speedSelect.fire('change');
    check('persist: changing the control stores the choice player wide',
        store['reggie-inky-text-speed'] === 'brisk');
    const t5 = await runVisit('tw-save-5');
    check('persist: a later visit reads the stored choice',
        t5.speedSelect.value === 'brisk');
    check('brisk: the reveal interval runs at 10ms',
        activeIntervals().length === 1 && activeIntervals()[0].delay === 10);
    driveIntervals(1000);
    check('brisk: the reveal completes and choices appear',
        storyText(t5.storyEl) === fullOpening && !!findButton(t5.choicesEl, 'Go left'));

    // ------------------------------------------------- the six second cap
    store['reggie-inky-text-speed'] = 'steady';
    const t6 = await runVisit('tw-save-6', {}, longJson);
    check('cap: the long segment starts typing at 25ms steps',
        activeIntervals().length === 1 && activeIntervals()[0].delay === 25);
    const capSteps = driveIntervals(1000);
    check('cap: a 1000 character segment finishes within the 240 step budget',
        capSteps > 0 && capSteps <= 240);
    check('cap: the long segment is fully revealed at the end',
        storyText(t6.storyEl).length === 1000 && !!findButton(t6.choicesEl, 'Finish'));

    // ------------------------------------------------ reduced motion default
    delete store['reggie-inky-text-speed'];
    reducedMotion = true;
    const createdBeforeRm = intervalsCreated;
    const t7 = await runVisit('tw-save-7');
    check('reduced motion: with no stored choice the effective speed is Instant',
        t7.speedSelect.value === 'instant'
        && storyText(t7.storyEl) === fullOpening
        && !!findButton(t7.choicesEl, 'Go left')
        && intervalsCreated === createdBeforeRm);
    reducedMotion = false;
    const t8 = await runVisit('tw-save-8');
    check('no preference: with no stored choice the default is Steady and typing runs',
        t8.speedSelect.value === 'steady'
        && activeIntervals().length === 1 && activeIntervals()[0].delay === 25
        && t8.choicesEl.children.length === 0);
    t8.storyEl.click(); // tidy up the running reveal
    reducedMotion = true;

    // ---------------------------------------------------- resume types in
    store['reggie-inky-text-speed'] = 'instant';
    const r1 = await runVisit('tw-save-9');
    findButton(r1.choicesEl, 'Go right').click();
    await new Promise((r) => setTimeout(r, 10));
    check('resume setup: the first visit reached the right passage with a save written',
        storyText(r1.storyEl).indexOf('Right passage text.') >= 0 && !!store['tw-save-9']);
    store['reggie-inky-text-speed'] = 'steady';
    const r2 = await runVisit('tw-save-9');
    const cont = findButton(r2.choicesEl, 'Continue where I left off');
    check('resume: the Continue offer is shown', !!cont);
    cont.click();
    await new Promise((r) => setTimeout(r, 10));
    check('resume: the restored segment types (choices wait, text partial)',
        activeIntervals().length === 1
        && findButton(r2.choicesEl, 'Knock twice') === null
        && storyText(r2.storyEl).length < 'Right passage text.'.length);
    driveIntervals(1000);
    check('resume: the restored segment completes on stage only',
        storyText(r2.storyEl) === 'Right passage text.'
        && !!findButton(r2.choicesEl, 'Knock twice'));
    check('resume: the Welcome back banner is shown',
        r2.statusEl.textContent.indexOf('Welcome back') >= 0);

    // -------------------------------------- ending types before its link
    store['reggie-inky-text-speed'] = 'steady';
    const e1 = await runVisit('tw-save-10', {
        nextUrl: 'https://example.test/next-adventure/',
        nextTitle: 'Onward to the next adventure'
    });
    driveIntervals(1000); // opening segment typed
    findButton(e1.choicesEl, 'Go left').click();
    await new Promise((r) => setTimeout(r, 10));
    driveIntervals(1000); // left segment typed
    findButton(e1.choicesEl, 'Push the door').click();
    await new Promise((r) => setTimeout(r, 10));
    check('ending: the final segment is typing and the next link is not shown yet',
        activeIntervals().length === 1
        && !e1.choicesEl.children.find(function (c) { return c.tagName === 'A'; }));
    driveIntervals(1000);
    const nextLink = e1.choicesEl.children.find(function (c) { return c.tagName === 'A'; });
    check('ending: the end message and next link appear once the segment has typed',
        storyText(e1.storyEl) === 'Door passage text.'
        && !!nextLink && nextLink.href === 'https://example.test/next-adventure/');

    // ------------------------------- speed change applies from next segment
    store['reggie-inky-text-speed'] = 'steady';
    const m1 = await runVisit('tw-save-11');
    driveIntervals(1000); // opening typed at Steady
    m1.speedSelect.value = 'instant';
    m1.speedSelect.fire('change');
    findButton(m1.choicesEl, 'Go left').click();
    await new Promise((r) => setTimeout(r, 10));
    check('mid game change: the next segment renders instantly whole, with choices',
        storyText(m1.storyEl) === 'Left passage text.'
        && !!findButton(m1.choicesEl, 'Push the door')
        && activeIntervals().length === 0);

    // ------------------------------------------------------ restart types
    store['reggie-inky-text-speed'] = 'steady';
    const m2 = await runVisit('tw-save-12');
    driveIntervals(1000);
    findButton(m2.choicesEl, 'Go left').click();
    await new Promise((r) => setTimeout(r, 10));
    driveIntervals(1000);
    m2.restartBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    check('restart: the opening segment types again from the beginning',
        activeIntervals().length === 1 && m2.choicesEl.children.length === 0);
    driveIntervals(1000);
    check('restart: the opening segment completes with its choices',
        storyText(m2.storyEl) === fullOpening && !!findButton(m2.choicesEl, 'Go left'));

    clearAllIntervals();
    console.log('\n' + (failures ? failures + ' FAILURES' : 'ALL TYPEWRITER CHECKS PASSED'));
    process.exit(failures ? 1 : 0);
})().catch(function (e) {
    console.error('ERROR: ' + (e && e.stack || e));
    process.exit(1);
});
