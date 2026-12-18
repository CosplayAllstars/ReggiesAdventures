# Reggie Inky 1.3.0: stage mode, with typewriter reveal

Build note, 2026-12-18. Local build only: nothing pushed to GitHub,
nothing installed on the live site.

## What stage mode is

A third presentation for the `[reggie_inky]` shortcode, alongside
flow (the default growing transcript) and panel (`panel="600"`, a
fixed height scrolling panel). With `mode="stage"`, only the current
passage is on show. Following a choice fades the old passage out and
the new one in, the view returns to the top of the player, and the
new passage's text types in, typewriter style. There is no scrolling
through earlier passages at all.

## What changed, per file

- `plugin/reggie-inky/reggie-inky.php`
  - Version 1.2.1 to 1.3.0 (plugin header and `REGGIE_INKY_VERSION`).
  - New shortcode attribute `mode`. Only the exact value `stage`
    (any case, surrounding spaces trimmed) counts. A valid `panel`
    attribute wins over `mode="stage"` and stage is ignored, because
    the two are opposite answers to the same layout question and the
    panel is the more explicit instruction. An invalid panel value
    does not block stage mode.
  - In stage mode the player root gets the `reggie-inky-mode-stage`
    class and a `data-mode="stage"` attribute. Flow mode markup is
    unchanged (no `data-mode`).
  - In stage mode only, the toolbar gains a Text speed control: a
    plain label and select offering Instant, Steady and Brisk.
- `plugin/reggie-inky/js/reggie-inky.js`
  - Stage detection from `data-mode="stage"`, with a second guard:
    a player with a panel scroll region is never a stage player.
  - The player now tracks segments (a segment is everything the
    story says between two choice points). The full history is still
    collected and saved exactly as before; stage mode simply renders
    only the current segment. Saves now also record `segmentStart`,
    and a save without one (written by a 1.2.x player, or in flow or
    panel mode) has its last segment worked out from the last
    "chosen" entry in the history, so cross-mode and older saves
    resume onto the correct single passage.
  - On a choice in stage mode: fade out (unless reduced motion),
    swap the segment, fade in, and scroll the player root back to
    the top of the viewport (`scrollIntoView`, block start, smooth
    unless reduced motion). A restart clicked mid fade cannot apply
    the old choice to the fresh story (guarded).
  - Typewriter reveal, stage mode only: the segment's images render
    in full at once with the fade; its text paragraphs start empty
    and fill character by character, in order, driven by a
    `setInterval` stepper. The segment's choices are rendered only
    when the reveal completes. Clicking or tapping the story area
    completes the reveal instantly. Restart, resume and endings all
    go through the same reveal: a resumed game types its last
    segment, an ending types and only then shows the end message
    and any `next_url` continue link.
  - Speed control: the select reflects the reader's setting and
    stores changes in localStorage under the single player wide key
    `reggie-inky-text-speed` (not per story). A change applies from
    the next segment, never retroactively to a reveal in progress.
- `plugin/reggie-inky/css/reggie-inky.css`
  - Stage rules, all scoped to `.reggie-inky-mode-stage` so flow and
    panel appearance is untouched: story area `min-height: 340px`,
    a 250ms opacity transition on the story and choices, the
    faded-out state under `.reggie-inky-stage-fading`, transitions
    off under `prefers-reduced-motion`, and plain styling for the
    Text speed control.
- `plugin/reggie-inky/README.md` and `README.md` (repo root):
  shortcode docs now describe the three presentations, the
  typewriter and the speed control, and the panel precedence rule;
  a 1.3.0 Changes entry was added to the plugin README.
- Tests: new folder `tests-v130/` (see below). No `.ink` file, no
  compiled story and no image was touched.

## Choices worth noting

- **Min-height 340px** for the stage area: enough to hold a typical
  passage with its image on a phone without leaving a large empty
  stage under a two line passage, and it stops the page below the
  player jumping wildly between short and long passages.
- **Fade 250ms** each way (the swap happens at 260ms, just after
  the fade out completes). Skipped entirely, with an instant swap,
  when the reader's device prefers reduced motion.
- **Typewriter pace**: Steady is one character every 25ms, Brisk
  one every 10ms. No segment types for longer than about six
  seconds: if a segment would overrun at the base pace, the stepper
  reveals several characters per step instead of speeding the steps
  up, so the rhythm stays even. A 1000 character passage at Steady
  finishes in 200 steps (5 characters per step), inside the 240
  step budget.
- **Default speed**: Steady, unless the device prefers reduced
  motion, in which case the effective default is Instant (and the
  fade is skipped too). A speed the reader has explicitly chosen is
  always respected over that default.

## Test results

All run locally against the real plugin code, 2026-12-18.

- `tests-v130/test-player-stage.js` (Node, DOM stub): 29 of 29
  passed. Stage shows only the latest segment after several choices
  while the saved history keeps everything, resume shows only the
  last segment (including a legacy save with no segment start),
  restart returns to the opening segment only, an ending is reached
  and shown with its next link, the fade defers the swap and then
  completes, and flow and panel regressions behave as before.
- `tests-v130/test-player-typewriter.js` (Node, DOM stub, stubbed
  interval stepper): 35 of 35 passed. Reveal progresses character by
  character and completes, choices are absent before completion and
  present after, click to complete finishes instantly and cancels
  the interval, Instant never starts an interval, the speed choice
  persists under `reggie-inky-text-speed` and is read back on a
  later visit, Brisk steps at 10ms and Steady at 25ms, the six
  second cap holds, reduced motion defaults to Instant while no
  preference defaults to Steady, a resumed segment types, an ending
  types before its continue link appears, a mid game speed change
  applies from the next segment, and restart types the opening
  segment again.
- `tests-v130/test-php-stage.php` (PHP, WordPress stubs): 29 of 29
  passed. Version is 1.3.0, story version unchanged, stage markup
  and the speed control render as designed, invalid mode values are
  ignored, panel wins over stage, an invalid panel does not block
  stage. `php -l` is clean on the plugin file. (The task brief said
  there was no PHP binary in this environment; there is one in this
  build session, so the PHP was linted and exercised for real, not
  only read.)
- `tests-v120/test-player-images.js`: 20 of 20 passed (image
  assignment resolution and panel behaviour unchanged).
- `tests-v120/test-php-harness.php`: 60 passed, 1 failed. The one
  failure is the harness's own hardcoded check "plugin version is
  1.2.1", superseded by the 1.3.0 check in the tests-v130 harness.
  The old harness was left untouched as the 1.2.x record.
- `v13/test-v13.js` (the story's own suite, run with NODE_PATH
  pointed at the local inkjs install): directed tests 22 of 22
  passed and the suite exited cleanly. The story was not changed by
  this build.

## Unproved and worth knowing

- Everything above is stub-level proof. Stage mode has not yet been
  installed anywhere or seen in a real browser: the fade, the
  typing, the sticky toolbar and the speed control all need a play
  test on the draft page (and at phone width) after install, as
  with previous releases.
- `scrollIntoView` puts the player root at the very top of the
  viewport. A site with a tall sticky header could tuck the toolbar
  under it; this was kept simple on purpose and should be judged on
  the real page.
- The story area is an `aria-live` region, as before. Typing mutates
  it character by character, which may make screen readers announce
  repeatedly; this has not been tested with a real screen reader.
  Readers who find it a problem can pick Instant, and reduced motion
  devices get Instant by default.
- Saved games from 1.2.x resume in stage mode (proved at stub
  level), but a game saved mid segment in 1.3.0 and resumed under a
  1.2.x player, if anyone rolled back, would show the full
  transcript as before: the extra `segmentStart` field is ignored
  by the old player and the history shape is unchanged.
