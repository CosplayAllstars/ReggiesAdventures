// Compile and test harness for Reggie and the Thirteenth Hour, Version 13.
// Usage: node test-v13.js
const fs = require('fs');
const path = require('path');
const { Compiler } = require('inkjs/full');
const { Story } = require('inkjs');

const SRC = path.join(__dirname, 'Reggie_and_the_Thirteenth_Hour_Version_13.ink');
const src = fs.readFileSync(SRC, 'utf8');

let storyJson = null;
const errors = [], warnings = [];
try {
  const opts = {
    onError: (msg, type) => { (type === 1 ? warnings : errors).push(String(msg)); },
    fileHandler: { ResolveInkFilename: (f) => f, LoadInkFileContents: (f) => fs.readFileSync(f, 'utf8') }
  };
  storyJson = new Compiler(src, opts).Compile().ToJson();
} catch (e) {
  errors.push('COMPILE EXCEPTION: ' + e.message);
}
console.log('COMPILE_ERRORS=' + errors.length);
errors.forEach(e => console.log('  ERR: ' + e));
console.log('COMPILE_WARNINGS=' + warnings.length);
warnings.forEach(w => console.log('  WARN: ' + w));
if (!storyJson) process.exit(1);

fs.writeFileSync(path.join(__dirname, 'story.json'), storyJson);
console.log('STORY_JSON_BYTES=' + storyJson.length);

const images = [...src.matchAll(/#\s*IMAGE:\s*(\S+)/g)].map(m => m[1]);
console.log('IMAGE_TAGS=' + images.length + ' UNIQUE=' + new Set(images).size);

// ---------------------------------------------------------------------------
// Random walks
// ---------------------------------------------------------------------------
const WALKS = 2000;
const endings = {};
let runtimeErrors = 0, completed = 0, stuck = 0, totalSteps = 0;
const errorSamples = [];
for (let w = 0; w < WALKS; w++) {
  const s = new Story(storyJson);
  let steps = 0;
  try {
    while (true) {
      while (s.canContinue) {
        s.Continue();
        steps++;
        (s.currentTags || []).forEach(t => {
          const m = t.match(/ENDING:\s*(\S+)/);
          if (m) endings[m[1]] = (endings[m[1]] || 0) + 1;
        });
        if (steps > 10000) break;
      }
      if (steps > 10000) { stuck++; break; }
      if (s.currentChoices.length === 0) { completed++; break; }
      s.ChooseChoiceIndex(Math.floor(Math.random() * s.currentChoices.length));
    }
  } catch (e) {
    runtimeErrors++;
    if (errorSamples.length < 10) errorSamples.push('walk ' + w + ' step ' + steps + ': ' + e.message);
  }
  totalSteps += steps;
}
console.log('WALKS=' + WALKS + ' COMPLETED=' + completed + ' RUNTIME_ERRORS=' + runtimeErrors + ' STUCK=' + stuck);
console.log('AVG_STEPS=' + (totalSteps / WALKS).toFixed(1));
console.log('ENDINGS=' + JSON.stringify(endings));
errorSamples.forEach(e => console.log('  RT: ' + e));

// ---------------------------------------------------------------------------
// Directed tests
// ---------------------------------------------------------------------------
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + (extra ? ' -- ' + extra : '')); }
}

function newRun() {
  const s = new Story(storyJson);
  const run = { story: s, ending: null, text: [] };
  run.drain = () => {
    while (s.canContinue) {
      run.text.push(s.Continue());
      (s.currentTags || []).forEach(t => {
        const m = t.match(/ENDING:\s*(\S+)/);
        if (m) run.ending = m[1];
      });
    }
  };
  run.choices = () => { run.drain(); return s.currentChoices.map(c => c.text); };
  run.choose = (substr) => {
    run.drain();
    const idx = s.currentChoices.findIndex(c => c.text.includes(substr));
    if (idx < 0) throw new Error('choice not offered: "' + substr + '", offered: ' + s.currentChoices.map(c => c.text).join(' | '));
    s.ChooseChoiceIndex(idx);
    run.drain();
  };
  run.var = (name) => s.variablesState[name];
  run.drain();
  return run;
}

function toDrive(run) {
  run.choose('Examine the gatehouse');
  run.choose('Ask Violet about the gates');
  run.choose('Pull the release lever');
  run.choose('Enter the drive');
}
function getSilverKey(run) {
  run.choose('Explore the gardens');
  run.choose('Inspect the fountain');
  run.choose('Reach beneath the water'); // back at gardens
}

// --- GARD-02 and GARD-04, reservoir servants entrance route ---
try {
  const r = newRun();
  toDrive(r);
  r.choose('Explore the gardens');
  r.choose('Enter the glasshouse');
  r.choose('Return to the gardens');
  const menu1 = r.choices();
  check('GARD-02 full garden menu after returning from glasshouse',
    ['Inspect the fountain', 'Enter the glasshouse', 'Search the statues', 'Return to the entrance hall']
      .every(t => menu1.includes(t)), menu1.join(' | '));
  r.choose('Inspect the fountain');
  r.choose('Reach beneath the water');
  const menu2 = r.choices();
  check('GARD-04 silver key collected', r.var('has_silver_key') === true);
  check('GARD-04 full garden menu after collecting silver key',
    ['Inspect the fountain', 'Enter the glasshouse', 'Search the statues', 'Return to the entrance hall']
      .every(t => menu2.includes(t)), menu2.join(' | '));
  r.choose('Enter the glasshouse');
  r.choose('Follow the service path');
  r.choose('Unlock the iron door');
  check('Reservoir servants entrance route completes',
    r.var('visited_reservoir') === true && r.choices().includes('Inspect the platform'),
    r.choices().join(' | '));
} catch (e) { check('GARD/reservoir run', false, e.message); }

// --- Observatory key and disc independence ---
try {
  const r = newRun();
  toDrive(r);
  getSilverKey(r); // at gardens, silver only
  r.choose('Return to the entrance hall');
  r.choose('Find the observatory');
  r.choose('Inspect the brass controls');
  const c = r.choices();
  check('Observatory: silver key control offered without disc',
    c.some(t => t.includes('Turn the silver key')) && !c.some(t => t.includes('Fit the brass disc')),
    c.join(' | '));
  r.choose('Turn the silver key');
  check('Observatory: silver control tests independently',
    r.var('has_tested_silver_control') === true && r.var('has_tested_disc_control') === false);
} catch (e) { check('Observatory silver independence run', false, e.message); }

try {
  const r = newRun();
  toDrive(r);
  r.choose('Enter Clawsworth Hall');
  r.choose('Examine the grandfather clock');
  r.choose('Inspect the small keyhole'); // brass key, back at entrance hall
  r.choose('Visit the library');
  r.choose('Examine the desk');
  r.choose('Open the compartment'); // disc, back at library
  r.choose('Return to the entrance hall');
  r.choose('Find the observatory');
  r.choose('Inspect the brass controls');
  const c = r.choices();
  check('Observatory: disc control offered without silver key',
    c.some(t => t.includes('Fit the brass disc')) && !c.some(t => t.includes('Turn the silver key')),
    c.join(' | '));
  r.choose('Fit the brass disc');
  check('Observatory: disc control tests independently',
    r.var('has_tested_disc_control') === true && r.var('has_tested_silver_control') === false);
} catch (e) { check('Observatory disc independence run', false, e.message); }

// --- Shared route to final decision ---
function toFinalDecision(run, opts) {
  toDrive(run);
  getSilverKey(run); // gardens
  if (opts.map) { run.choose('Enter the glasshouse'); run.choose('Return to the gardens'); }
  run.choose('Return to the entrance hall');
  run.choose('Examine the grandfather clock');
  run.choose('Inspect the small keyhole'); // brass key
  run.choose('Visit the library');
  run.choose('Examine the desk');
  run.choose('Open the compartment'); // disc
  run.choose('Look for the missing journal');
  run.choose('Return to the library');
  run.choose('Return to the entrance hall');
  if (opts.letter) {
    run.choose('Visit the portrait gallery');
    run.choose("Examine Vale's portrait");
    run.choose('Return to the gallery');
    run.choose('Return to the entrance hall');
  }
  if (opts.trustEdmund) {
    run.choose('Climb the staircase');
    run.choose('Follow the western corridor');
    run.choose('Ask about the fossil collection');
    run.choose('Ask her to help investigate');
    run.choose('Return to the staircase');
    run.choose('Return to the entrance hall');
  }
  run.choose('Find the observatory');
  run.choose('Inspect the brass controls');
  run.choose('Turn the silver key'); // has_tested_controls = true
  run.choose('Use the journal to set the sequence'); // final decision
}

// --- Ending: mechanism-destroyed (provisional gating) ---
try {
  const r = newRun();
  toFinalDecision(r, {});
  const c = r.choices();
  check('Destroy choice offered at final decision',
    c.some(t => t.includes('Destroy the mechanism')), c.join(' | '));
  r.choose('Destroy the mechanism');
  r.drain();
  check('Ending mechanism-destroyed reachable',
    r.ending === 'mechanism-destroyed' && r.var('did_destroy_mechanism') === true,
    'ending=' + r.ending);
} catch (e) { check('Destroy ending run', false, e.message); }

// --- Ending: truth-revealed ---
try {
  const r = newRun();
  toFinalDecision(r, { map: true, letter: true });
  const c = r.choices();
  check('Release choice offered at final decision',
    c.some(t => t.includes('Release the complete record')), c.join(' | '));
  r.choose('Release the complete record');
  r.drain();
  check('Ending truth-revealed reachable',
    r.ending === 'truth-revealed' && r.var('did_release_record') === true,
    'ending=' + r.ending);
} catch (e) { check('Release ending run', false, e.message); }

// --- Ending: truth-preserved ---
try {
  const r = newRun();
  toFinalDecision(r, { trustEdmund: true });
  const c = r.choices();
  check('Rescue choice offered at final decision',
    c.some(t => t.includes('Rescue the truth')), c.join(' | '));
  r.choose('Rescue the truth');
  r.drain();
  check('Ending truth-preserved reachable',
    r.ending === 'truth-preserved' && r.var('did_preserve_truth') === true,
    'ending=' + r.ending);
} catch (e) { check('Rescue ending run', false, e.message); }

// --- No double counting on repeat visits ---
try {
  const r = newRun();
  r.choose('Study the family crest');
  const after1 = r.var('clues');
  r.choose('Return to the gate approach');
  r.choose('Study the family crest');
  check('Crest clue counted once on repeat visits', after1 === 1 && r.var('clues') === 1,
    'clues=' + r.var('clues'));
} catch (e) { check('Crest double count run', false, e.message); }

try {
  const r = newRun();
  toDrive(r);
  r.choose('Enter Clawsworth Hall');
  r.choose('Visit the library');
  r.choose('Look for the missing journal');
  const after1 = r.var('clues');
  r.choose('Return to the library');
  r.choose('Look for the missing journal');
  check('Journal clue counted once on repeat visits', r.var('clues') === after1,
    'clues ' + after1 + ' -> ' + r.var('clues'));
} catch (e) { check('Journal double count run', false, e.message); }

// --- Shared closing beat: each ending reaches it and terminates ---
try {
  const r = newRun();
  toFinalDecision(r, { map: true, letter: true });
  r.choose('Release the complete record');
  r.drain();
  const text = r.text.join('\n');
  check('Closing beat: truth-revealed reaches the shared coming soon beat',
    r.ending === 'truth-revealed' && text.includes('More adventures are coming soon.'),
    'ending=' + r.ending);
  check('Closing beat: truth-revealed terminates cleanly',
    !r.story.canContinue && r.story.currentChoices.length === 0);
} catch (e) { check('Closing beat truth-revealed run', false, e.message); }

try {
  const r = newRun();
  toFinalDecision(r, { trustEdmund: true });
  r.choose('Rescue the truth');
  r.drain();
  const text = r.text.join('\n');
  check('Closing beat: truth-preserved reaches the shared coming soon beat',
    r.ending === 'truth-preserved' && text.includes('More adventures are coming soon.'),
    'ending=' + r.ending);
  check('Closing beat: truth-preserved terminates cleanly',
    !r.story.canContinue && r.story.currentChoices.length === 0);
} catch (e) { check('Closing beat truth-preserved run', false, e.message); }

try {
  const r = newRun();
  toFinalDecision(r, {});
  r.choose('Destroy the mechanism');
  r.drain();
  const text = r.text.join('\n');
  check('Closing beat: mechanism-destroyed reaches the shared coming soon beat',
    r.ending === 'mechanism-destroyed' && text.includes('More adventures are coming soon.'),
    'ending=' + r.ending);
  check('Closing beat: mechanism-destroyed terminates cleanly',
    !r.story.canContinue && r.story.currentChoices.length === 0);
} catch (e) { check('Closing beat mechanism-destroyed run', false, e.message); }

console.log('DIRECTED_PASS=' + pass + ' DIRECTED_FAIL=' + fail);
