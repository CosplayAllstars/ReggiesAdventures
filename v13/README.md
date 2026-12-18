# Reggie and the Thirteenth Hour, Version 13

Fixed Ink source, compiled story and tests. Built 18 December 2026 from
`Reggie_and_the_Thirteenth_Hour_Version_12.ink`, following the Inky review
of the same date. Nothing here has been put on the live website.

## Files

- `Reggie_and_the_Thirteenth_Hour_Version_13.ink` - the fixed story source.
- `story.json` - the compiled story (this is the file the plugin ships).
- `test-v13.js` - compile check, 2,000 random playthroughs, directed tests.
- `choice-audit.txt` - every one of the 144 choices and the decision made.
- `image-list.txt` - the 45 unique images the story references.

## What changed from Version 12

1. Choice audit: 126 hub and navigation choices are now sticky (`+`), so
   they stay available on repeat visits. This fixes GARD-02, GARD-04 and
   the "ran out of content" errors. 18 genuine one-off choices stay
   once-only (`*`): pulling the gate lever, waiting for the bells, the two
   stable yard searches, taking the brass key, comparing the disc, taking
   the silver key, unlocking the iron door, inserting the disc in the
   boiler room, opening the desk compartment, inspecting the handwriting,
   preparing the mechanism, the two observatory control tests, setting the
   sequence, and the three final decision choices.
2. One-time guards added where a knot body awarded a clue on every visit:
   the family crest, the upper window, the telescope and the journal.
   Three new variables (`has_logged_crest_clue`, `has_logged_window_clue`,
   `has_logged_telescope_clue`); the journal uses `has_journal` itself.
   Other repeat-visit awards were already flag guarded in Version 12.
3. Version labelling corrected: header and player facing tag now say
   13.0 (they said 8.0), with a Version 13 change log in the header.
4. PROVISIONAL, pending Simon's confirmation: the mechanism-destroyed
   ending was unreachable as written. The destroy choice required
   `not understands_clock`, but the only route into the final decision
   sets `understands_clock = true` first. The condition was dropped, so
   the destroy choice is offered to any player who has tested the
   controls. One line, easy to reverse.

## Running the tests

```
NODE_PATH=<path to node_modules containing inkjs> node test-v13.js
```

The harness recompiles the source, rewrites `story.json`, runs the random
playthroughs and then the directed tests.
