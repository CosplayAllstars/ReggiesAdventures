/*
===============================================================================
REGGIE AND THE THIRTEENTH HOUR
VERSION 13.0

VERSION 13 CHANGES:
- Fixes the navigation defect behind reports GARD-02 and GARD-04 and the
  "ran out of content" errors: hub and navigation choices are now sticky
  (+) so they remain available on repeat visits. Genuine one-off choices
  (item pickups, mechanism tests, the final decision) stay once-only (*).
- Adds one-time guards so the crest, upper window, telescope and journal
  clue awards cannot be counted more than once on repeat visits.
- PROVISIONAL, pending Simon's confirmation: the mechanism-destroyed
  ending was unreachable as written, because the only route into the final
  decision sets understands_clock = true while the destroy choice required
  it to be false. The destroy choice is now offered to any player who has
  tested the controls (the "not understands_clock" condition was dropped).
  This is a one line change and easy to reverse.
- Corrects the version labelling (header and player facing tag said 8.0).
- Adds one short closing beat shared by all three endings, noting
  that more of Reggie's adventures are coming soon. Simon decided
  on 18 December 2026 to defer ending specific sequel hooks until
  the follow-on adventures actually exist; the reasoning and the
  earlier per ending mapping are recorded in ending-hooks.md.

VERSION 8 CHANGES:
- Removes divider tags from the reservoir choice block after the reported end-of-content error.
- Makes trust awards one-time per ally.
- Separates the garden, boiler-plan, gallery-plate and reservoir-inscription evidence flags.
- Allows the silver key and brass disc controls to be tested independently.
- Routes the final inspection back through the conditional ending decision.

VERSION 7 CHANGES:
- Retains Version 6's daytime setting, clock-description and gate-release fixes.
- Restores passage-divider image directives from Version 5.
- Separates boiler-room introduction from repeat visits and workbench searches.
- Lists discovered evidence and named allies in the evidence summary.
- Adds varied, randomly selected Reggie advice responses.
- Presents reservoir choices directly after the reservoir introduction.
- Uses shorter return descriptions for the boiler room and reservoir.

AUTHOR'S NOTE:
Version 6 refines the adventure from the gates of Clawsworth Hall, with new
locations, characters, exploration routes, persistent discoveries, conditional
dialogue, reusable functions, game-state queries and multiple endings.

Image tags use paths relative to the exported web player, for example:
# IMAGE: images/clawsworth_entrance_gates.jpg
Other metadata tags such as # SFX, # MUSIC and # LOCATION are labels for a
future game interface; they do not play sounds or music by themselves.

Version 13 retains the explicit -> start divert. Test the complete source in
Inky before integrating it into a website or game.
===============================================================================
*/

// -----------------------------------------------------------------------------
// GLOBAL VARIABLES
// -----------------------------------------------------------------------------

VAR trust_violet = 0
VAR trust_edmund = 0
VAR trust_ada = 0

VAR clues = 0
VAR gates_open = false
VAR visited_drive = false
VAR met_violet = false
VAR met_lodgekeeper = false
VAR has_gatehouse_note = false
VAR has_clock_tower_sketch = false
VAR examined_garden_statues = false
VAR heard_bells = false
VAR did_release_record = false
VAR did_preserve_truth = false
VAR did_destroy_mechanism = false

VAR visited_gardens = false
VAR visited_library = false
VAR visited_gallery = false
VAR visited_boiler_room = false
VAR visited_observatory = false
VAR visited_reservoir = false

VAR has_brass_key = false
VAR has_silver_key = false
VAR has_clock_disc = false
VAR has_journal = false
VAR has_fossil = false
VAR has_map = false
VAR has_letter = false

VAR knows_password = false
VAR understands_clock = false
VAR helped_edmund = false
VAR met_ada = false
VAR learned_vale_truth = false
VAR opened_passage = false
VAR clock_started = false
VAR warned_victoria = false
VAR solved_riddle = false

VAR has_warned_violet = false
VAR has_examined_portrait = false
VAR has_read_inscription = false
VAR has_tested_controls = false
VAR has_seen_blueprint = false
VAR has_inspected_reservoir = false
VAR has_found_reservoir_seam = false
VAR has_logged_bell_clue = false
VAR has_trusted_violet = false
VAR has_trusted_edmund = false
VAR has_trusted_ada = false
VAR has_boiler_plans = false
VAR has_garden_statue_clue = false
VAR has_reservoir_inscription = false
VAR has_gallery_plate = false
VAR has_tested_silver_control = false
VAR has_tested_disc_control = false
VAR has_logged_fountain_riddle = false
VAR has_logged_gate_opening = false
VAR has_logged_family_records = false
VAR has_logged_portrait = false
VAR has_logged_gallery_plate = false
VAR has_logged_clock_alignment = false
VAR has_logged_crest_clue = false
VAR has_logged_window_clue = false
VAR has_logged_telescope_clue = false

// Start the story explicitly. Knots do not run automatically.
-> start


// =============================================================================
// OPENING
// =============================================================================

=== start ===
# IMAGE: images/clawsworth_entrance_gates.jpg
# CLASS: chapter-opening
# MUSIC: mystery_theme

# THE THIRTEENTH HOUR
# VERSION: 13.0

The rain has stopped, but Clawsworth Hall is far from peaceful.

Somewhere inside the ancient house, a clock strikes thirteen.

You count the chimes twice. There is no mistaking them. Thirteen.

At your side, Reggie the Raptor raises his head. His nostrils flare, and a low rumble rolls through his chest.

"Well," you say, "that's not in the visitor's guide."

Reggie gives you a look that suggests the visitor's guide is not the only thing at Clawsworth Hall that could do with a thorough revision.

The great front door stands ajar, but first you must pass through the gates and cross the grounds.

Beyond the front door lies a mystery involving a missing journal, an unfinished clock and a secret that the Clawsworth family has guarded for generations.

You have until the clock is understood to discover what happened.

Or, judging by that clock, perhaps until thirteen o'clock.

# IMAGE: images/passage-divider.png

-> gate_approach



// =============================================================================
// THE GATES, GATEHOUSE AND DRIVE
// =============================================================================

=== gate_approach ===
# IMAGE: images/clawsworth_entrance_gates.jpg
# LOCATION: entrance-gates
# MUSIC: mystery_theme

Clawsworth Hall stands beyond a pair of tall wrought-iron gates. Their spear
points catch the daylight, and the family crest has almost vanished beneath
years of weather.

A clock above the gatehouse shows twelve minutes to twelve.

Then, from somewhere beyond the walls, a bell rings thirteen times.

Reggie lifts his head. The last note seems to linger in the ironwork.

"Well," you say, "at least the house has made an effort to announce itself."

Reggie gives a low rumble and studies the gate's lock.

# IMAGE: images/passage-divider.png

+ [Try to open the gates] -> gate_lock
+ [Examine the gatehouse] -> gatehouse
+ [Study the family crest] -> gate_crest
+ [Look through the gates towards the Hall] 
    Beyond the gates, a gravel drive curves between tall trees towards the house.
    A pale shape moves behind an upstairs window.
    -> gate_approach


=== gatehouse ===
# IMAGE: images/clawsworth_gatehouse.jpg
# LOCATION: gatehouse

The gatehouse is a small stone building with a slate roof. Its door is ajar.

Inside, daylight falls across a desk, a register of visitors and a brass bell-pull. A drawer is marked ESTATE KEYS, and a lantern hangs above the desk.

A woman in a dark coat steps out from behind the door.

"You're late," she says. "Though, to be fair, the clock has been wrong for
longer than I have been alive."

She introduces herself as Miss Violet Pickering, archivist and temporary
keeper of the estate records.

~ met_violet = true

Violet looks at Reggie, then decides that a talking raptor is not the strangest
thing she has encountered at Clawsworth Hall.

-> gatehouse_choices


=== gatehouse_choices ===
# IMAGE: images/passage-divider.png

+ [Ask Violet about the gates] -> gatehouse_about_gates
+ [Ask about the thirteenth bell] -> gatehouse_bell
+ [Search the desk] -> gatehouse_desk
+ [Return to the gates] -> gate_approach


=== gatehouse_about_gates ===
"The main lock sticks. The release lever is in the little room beside the
bell-pull. The key was removed years ago."
{not has_trusted_violet:
    ~ trust_violet = trust_violet + 1
    ~ has_trusted_violet = true
}
-> gatehouse_release


=== gatehouse_bell ===
Violet's expression tightens.
"The bell has no clapper. I checked it myself this afternoon."
~ heard_bells = true
{not has_logged_bell_clue:
    ~ clues = clues + 1
    ~ has_logged_bell_clue = true
}
-> gatehouse_choices


=== gatehouse_desk ===
{not has_gatehouse_note:
    Among the registers, you find a folded note in an unfamiliar hand.
    "When the eye looks east, open the road below."
    ~ has_gatehouse_note = true
    ~ clues = clues + 1
    # ITEM: gatehouse-note
}
{has_gatehouse_note:
    You have already found the folded note among the registers.
    Its instruction remains clear: "When the eye looks east, open the road below."
}
-> gatehouse_choices


=== gatehouse_release ===
# IMAGE: images/clawsworth_gatehouse_lever.jpg
The release room smells of damp stone and machine oil. A long iron lever is
connected to the gate mechanism by a chain that disappears through the wall.

A small brass plate reads:

ESTATE RELEASE
PULL ONCE. WAIT FOR THE SECOND BELL.

Reggie leans towards the lever, but you hold up a hand.

# IMAGE: images/passage-divider.png

* [Pull the release lever]
    You pull. Somewhere beneath the drive, a chain rattles and a heavy bolt
    slides back. The gates open a couple of feet, then stop.
    -> gate_second_bell
+ [Inspect the mechanism first]
    The chain is under tension, but nothing appears broken. A small catch has
    been fitted to prevent the lever being pulled twice.
    -> gatehouse_release
+ [Return to Violet] -> gatehouse_choices


=== gate_second_bell ===
# IMAGE: images/clawsworth_gates_partly_open.jpg
You wait.

For several seconds, nothing happens. Then a single bell sounds from somewhere
inside the estate. A second follows it.

On the second bell, the gates begin to swing inwards.

~ gates_open = true
{not has_logged_gate_opening:
    ~ clues = clues + 1
    ~ has_logged_gate_opening = true
}

Reggie gives a pleased chuff.

"Don't look so smug," you tell him. "You didn't pull the lever."

# IMAGE: images/passage-divider.png

+ [Enter the drive] -> drive
* [Wait and listen to the bells]
    A third sound follows the second: not a bell, but a metallic click beneath
    the gravel.
    ~ heard_bells = true
    ~ clues = clues + 1
    -> drive


=== gate_crest ===
# IMAGE: images/clawsworth_family_crest_gate.jpg
The crest shows a crescent moon above an open eye. Thirteen tiny marks form a
ring around the eye.

The design resembles the symbol described in the journal, though you have not
yet found the journal.

{has_gatehouse_note:
    The note's instruction about the eye looking east comes back to you.
}

{not has_logged_crest_clue:
    ~ clues = clues + 1
    ~ has_logged_crest_clue = true
}

# IMAGE: images/passage-divider.png

+ [Try the gates again] -> gate_lock
+ [Return to the gate approach] -> gate_approach


=== gate_lock ===
# IMAGE: images/clawsworth_gate_lock.jpg
The main gate is secured by an old iron lock. It has no ordinary keyhole.
Instead, a narrow slot sits beneath a circular plate marked with thirteen
notches.

{has_brass_key:
    Your brass key is too small for the main lock, but its shape fits a tiny
    maintenance hatch beside the plate.
}
{has_gatehouse_note:
    The note suggests that the mechanism responds to the eye facing east.
}

+ {not gates_open} [Inspect the maintenance hatch]
    Behind the hatch is a small release catch. It is stiff, but it moves.
    -> gatehouse_release
+ {not gates_open} [Try the lock without inspecting it]
    The lock does not move. Reggie sniffs at the plate, then scratches at the
    ground beside the right-hand post.
    -> gatehouse
+ {gates_open} [Walk through the gates] -> drive
# IMAGE: images/passage-divider.png

+ [Return to the gate approach] -> gate_approach


=== drive ===
# IMAGE: images/clawsworth_gravel_drive.jpg
# LOCATION: drive

~ visited_drive = true

The gates close slowly behind you, leaving the road outside muffled and distant.

A gravel drive winds between yew trees. Clawsworth Hall rises ahead, all steep
gables, tall chimneys and tall windows. To your left, a path leads into the
gardens. To your right, a stable block stands beside a disused carriage house.

{has_gatehouse_note:
    The note's words return to you: "When the eye looks east, open the road
    below." The observatory must be important.
}

Reggie pauses to sniff a stone post. There is a fresh scratch in the dust at
its base, shaped like a small arrow pointing towards the stable block.

# IMAGE: images/passage-divider.png

+ [Enter Clawsworth Hall] -> entrance_hall
+ [Explore the gardens] -> gardens
+ [Return to the drive] -> drive
+ [Investigate the stable and carriage house] -> stable_yard
+ [Examine the light in the upper window] -> drive_window
+ [Return to the gates] -> gate_approach


=== drive_window ===
# IMAGE: images/clawsworth_hall_upper_window.jpg
The upper window is dim behind old glass.

A moment later, a pale shape passes behind the glass. It might be a person
or a curtain moving in a draught.

Reggie makes a soft chittering noise.

"Yes," you whisper. "I saw it too."

{not has_logged_window_clue:
    ~ clues = clues + 1
    ~ has_logged_window_clue = true
}

# IMAGE: images/passage-divider.png

+ [Go into the Hall] -> entrance_hall
+ [Search the stable yard] -> stable_yard
+ [Return to the drive] -> drive


=== stable_yard ===
# IMAGE: images/clawsworth_stable_yard.jpg
# LOCATION: stable-yard

The stable block has not housed a horse for decades. The carriage house is
filled with tarpaulins, broken harnesses and tools that look much too modern
to belong here.

A narrow workbench stands beneath a dusty window.

# IMAGE: images/passage-divider.png

* [Search the workbench]
    You find a sketch of the Hall's clock tower. An arrow points from the tower
    towards the eastern wing.
    ~ has_clock_tower_sketch = true
    ~ clues = clues + 1
    # ITEM: clock-tower-sketch
    -> stable_yard
* [Inspect the old carriage]
    The carriage bears the Clawsworth crest. Beneath the seat is a small metal
    plate stamped with the number 13.
    ~ clues = clues + 1
    -> stable_yard
+ [Follow the path to the gardens] -> gardens
+ [Return to the drive] -> drive



=== entrance_hall ===
# IMAGE: images/clawsworth_entrance_hall.jpg
# LOCATION: entrance-hall

The entrance hall rises through two storeys, its oak staircase curving towards a shadowed gallery.

A grandfather clock stands against the far wall. Its hands are fixed at twelve minutes to twelve.

A draught moves through the hall, though every window is shut.

{visited_gardens:
    The smell of damp earth still clings to your clothes.
}
{visited_library:
    You remember the journal's warning: "When the thirteenth hour sounds, seek the eye above the house."
}
{has_map:
    Your map shows a narrow passage beneath the eastern wing.
}

Reggie sniffs at the grandfather clock.

"Careful," you tell him. "We don't know what that thing does."

Reggie looks offended. He is perfectly capable of being careful. He simply prefers to keep his options open.

# IMAGE: images/passage-divider.png

+ [Speak to Lady Victoria Clawsworth] -> victoria_interview
+ [Examine the grandfather clock] -> grandfather_clock
+ [Climb the staircase] -> staircase
+ [Explore the gardens] -> gardens
+ [Visit the library] -> library
+ [Visit the portrait gallery] -> gallery
+ [Investigate the boiler room] -> boiler_room
+ [Find the observatory] -> observatory
+ [Ask Reggie what he thinks] -> reggie_advice
+ [Review the evidence so far] -> evidence_summary


=== victoria_interview ===
# IMAGE: images/lady_victoria_clawsworth.jpg
# CHARACTER: lady-victoria

Lady Victoria Clawsworth stands beside the fireplace, immaculate in dark green velvet.

"I presume you've heard the clock," she says.

"Everyone in the house heard it," you reply.

"Then everyone in the house will forget it."

Reggie gives a quiet, disapproving growl.

Lady Victoria glances at him. "Your companion appears to have a different opinion."

{warned_victoria:
    "You have already warned me," she says. "I understood you perfectly well."
}

# IMAGE: images/passage-divider.png

+ [Ask about the missing journal]
    "My grandfather's journal disappeared many years ago," Victoria says. "It was never found."
    -> journal
+ [Ask about Professor Vale]
    "Edmund Vale was a brilliant man," she says. "Brilliant men are often difficult to live with."
    -> vale_history
+ [Ask why the clock struck thirteen]
    "The clock has not worked properly since the night of the fire."
    -> grandfather_clock
+ [Warn her that the clock may be dangerous]
    ~ warned_victoria = true
    "I appreciate your concern," Victoria says, although her expression suggests otherwise.
    -> entrance_hall
+ [Return to the entrance hall] -> entrance_hall


=== grandfather_clock ===
# IMAGE: images/grandfather_clock_detail.jpg
# ITEM: clock-inspection

The clock's face is beautifully made, its aged brass fittings catching the daylight.

One section of the dial is darker than the rest, as though it has been handled or adjusted repeatedly.

Behind the glass, the pendulum hangs motionless.

{has_brass_key:
    The brass key you found fits a small keyhole beneath the dial.
}
{has_clock_disc:
    The circular disc you found bears the same thirteen markings.
}

* {not has_brass_key} [Inspect the small keyhole]
    You find a tiny brass key lodged behind the lower panel.
    ~ has_brass_key = true
    ~ clues = clues + 1
    # ITEM: brass-key
    -> entrance_hall
* {has_clock_disc} [Compare the disc with the clock face]
    The markings align. The disc belongs here, but the mechanism needs something else.
    ~ understands_clock = true
    {not has_logged_clock_alignment:
        ~ clues = clues + 1
        ~ has_logged_clock_alignment = true
    }
    -> entrance_hall
# IMAGE: images/passage-divider.png

+ [Listen to the mechanism]
    Behind the wooden case, you hear a faint metallic click.
    Reggie presses his snout against the lower panel.
    -> entrance_hall
+ [Leave the clock alone] -> entrance_hall


=== staircase ===
# IMAGE: images/clawsworth_staircase.jpg
The staircase creaks beneath your feet.

Halfway up, a portrait hangs slightly crooked. It shows a stern gentleman holding a silver object shaped like a crescent moon.

A narrow corridor leads towards the western rooms. Another passage descends behind a faded tapestry.

# IMAGE: images/passage-divider.png

+ [Examine the crooked portrait] -> gallery.ada_portrait
+ [Follow the western corridor] -> fossil_interview
+ [Inspect the tapestry] -> hidden_passage
+ [Return to the entrance hall] -> entrance_hall


// =============================================================================
// THE GARDENS
// =============================================================================

=== gardens ===
# IMAGE: images/clawsworth_garden_statues.jpg
# LOCATION: gardens

{not visited_gardens:
    ~ visited_gardens = true
    The gardens spread beneath a pale blue sky. Sunlight falls across the stone statues and tangled hedges. At the centre, an old fountain trickles despite the dry weather.

    Stone statues stand among tangled hedges. Reggie sniffs the air, then turns towards a path leading to the glasshouse.
}
{visited_gardens:
    You are back on the garden path. The fountain, glasshouse and damaged statues are all within reach.
}

# IMAGE: images/passage-divider.png

+ [Inspect the fountain] -> fountain
+ [Enter the glasshouse] -> glasshouse
+ [Search the statues] -> garden_statues
+ [Return to the entrance hall] -> entrance_hall


=== fountain ===
# IMAGE: images/clawsworth_fountain.jpg
The fountain's basin is covered in moss.

A carved inscription circles its rim:

"Three hands to turn, one eye to see.
The past is locked; the future is free."

Something glints beneath the water.

# IMAGE: images/passage-divider.png

* {not has_silver_key} [Reach beneath the water]
    Your fingers close around a cold silver key.
    ~ has_silver_key = true
    ~ clues = clues + 1
    # ITEM: silver-key
    -> gardens
+ [Study the inscription]
    ~ has_read_inscription = true
    ~ solved_riddle = true
    {not has_logged_fountain_riddle:
        ~ clues = clues + 1
        ~ has_logged_fountain_riddle = true
    }
    The inscription appears to describe a mechanism requiring three separate actions.
    -> gardens
+ [Return to the garden path] -> gardens


=== garden_statues ===
# IMAGE: images/clawsworth_garden_statues.jpg
The statues depict members of the Clawsworth family.

One figure has had its face deliberately scratched away. At its feet, someone has carved a small symbol: a circle divided into thirteen segments.

{has_map:
    The symbol matches the mark on your map.
}

{not examined_garden_statues:
    ~ clues = clues + 1
    ~ examined_garden_statues = true
    ~ has_garden_statue_clue = true
}

Reggie studies the damaged statue.

"Yes," you say. "Someone really didn't like that chap."

-> gardens


=== glasshouse ===
# IMAGE: images/clawsworth_glasshouse.jpg
The glasshouse is warm and humid.

Among the ferns and climbing plants, you discover a workbench covered in dust. A small drawer has been forced open.

Inside is a fragment of paper bearing a drawing of the observatory dome.

{not has_map:
    The reverse contains a rough plan of the eastern wing.
    ~ has_map = true
    ~ clues = clues + 1
    # ITEM: eastern-wing-map
}

A door at the rear of the glasshouse opens onto a narrow service path.

# IMAGE: images/passage-divider.png

+ [Follow the service path] -> servants_entrance
+ [Return to the gardens] -> gardens


// =============================================================================
// FOSSILS AND THE SERVANTS' WING
// =============================================================================

=== fossil_interview ===
# IMAGE: images/professor_penelope_fossil.jpg
# CHARACTER: professor-fossil

Professor Penelope Fossil is cataloguing a collection of ancient bones.

"Please don't touch anything," she says. "Some of these specimens are irreplaceable."

Reggie lowers his head to inspect a fossil skull.

"That one is not a toy either," the professor adds.

You explain the strange clock.

Her expression changes.

"The fire," she says. "The clock began behaving strangely after the fire."

# IMAGE: images/passage-divider.png

+ [Ask about the fossil collection] -> fossil_collection
+ [Ask about the fire] -> vale_history
+ [Return to the staircase] -> staircase


=== fossil_collection ===
# IMAGE: images/clawsworth_fossil_collection.jpg
The collection contains fossils from several expeditions.

One display is conspicuously empty. Its label reads:

SPECIMEN 13: REMOVED BY ORDER OF E. VALE.

{not has_fossil:
    Beneath the label lies a small fossil fragment.
    ~ has_fossil = true
    ~ clues = clues + 1
    # ITEM: fossil-fragment
}

Professor Fossil folds her arms.

"Vale insisted that the specimen was connected to the clock. I thought it was nonsense."

# IMAGE: images/passage-divider.png

+ [Ask her to help investigate]
    {not has_trusted_edmund:
        ~ trust_edmund = trust_edmund + 1
        ~ has_trusted_edmund = true
    }
    -> fossil_interview
+ [Return to the staircase] -> staircase


=== servants_entrance ===
# IMAGE: images/clawsworth_servants_entrance.jpg
A narrow passage runs behind the grand rooms of the house.

The walls are lined with old service bells. One bears the name VALE, though the brass plate has been scratched.

At the far end is a heavy iron door.

{has_silver_key:
    The silver key fits the small lock beside the door.
}

* {has_silver_key} [Unlock the iron door]
    ~ opened_passage = true
    -> reservoir
# IMAGE: images/passage-divider.png

+ [Follow the passage to the boiler room] -> boiler_room
+ [Return to the glasshouse] -> glasshouse


=== boiler_room ===
{not visited_boiler_room:
    # IMAGE: images/clawsworth_boiler_room.jpg
    # LOCATION: boiler-room
    The boiler room is a maze of pipes, valves and old gauges.

    A large brass plate reads:

    CLOCKWORK AUXILIARY
    DO NOT ENGAGE WITHOUT THE MASTER DISC

    Behind the plate is a circular recess.
    ~ visited_boiler_room = true
}
{visited_boiler_room:
    # IMAGE: images/clawsworth_boiler_room.jpg
    # LOCATION: boiler-room
    The pipes tick softly as the boiler cools. The workbench and the brass recess are where you left them.
}
{has_clock_disc:
    The disc you found appears to fit the recess.
}

# IMAGE: images/passage-divider.png
+ [Search the workbench] -> boiler_workbench
* {has_clock_disc and not opened_passage} [Insert the clock disc]
    The disc locks into place. Somewhere below you, a heavy mechanism shifts.
    ~ opened_passage = true
    -> reservoir
+ {opened_passage} [Re-examine the brass recess]
    The recess is empty now. The mechanism below has already shifted.
    -> boiler_room
+ [Return to the servants' entrance] -> servants_entrance
+ [Return to the entrance hall] -> entrance_hall

=== boiler_workbench ===
{not has_boiler_plans:
    You search the workbench and find a set of old plans. They show that the observatory mechanism is powered from below the eastern wing.
    ~ has_boiler_plans = true
    ~ has_seen_blueprint = true
    ~ clues = clues + 1
}
{has_boiler_plans:
    The workbench holds the plans you already found. The route beneath the eastern wing is marked in pencil.
}
# IMAGE: images/passage-divider.png
+ [Return to the boiler room] -> boiler_room
+ [Return to the entrance hall] -> entrance_hall


// =============================================================================
// THE LIBRARY AND THE JOURNAL
// =============================================================================

=== library ===
# IMAGE: images/clawsworth_library.jpg
# LOCATION: library

~ visited_library = true

The library smells of leather, dust and extinguished candles.

A rolling ladder stands beside a shelf labelled FAMILY RECORDS. On a nearby desk lies a book opened to a page about the Clawsworth clock.

{has_journal:
    You already have the journal. Its warning about the eye above the house remains important.
}

# IMAGE: images/passage-divider.png

+ [Search the family records] -> family_records
+ [Examine the desk] -> library_desk
+ [Look for the missing journal] -> journal
+ [Return to the entrance hall] -> entrance_hall


=== family_records ===
# IMAGE: images/clawsworth_family_records.jpg
The records contain a reference to Professor Edmund Vale, an engineer employed by the Clawsworth family in 1894.

A later entry has been torn out.

You find a handwritten note:

"Victoria must never be told what the thirteenth mark means."

{not learned_vale_truth:
    ~ clues = clues + 1
    ~ learned_vale_truth = true
}

# IMAGE: images/passage-divider.png

+ [Ask Victoria about the note] -> victoria_interview
+ [Return to the library] -> library


=== library_desk ===
# IMAGE: images/clawsworth_library_desk.jpg
The desk contains a brass ruler, a magnifying glass and a locked compartment.

{has_brass_key:
    The brass key opens the compartment.
}

* {has_brass_key} [Open the compartment]
    Inside is a circular brass disc marked with thirteen tiny symbols.
    ~ has_clock_disc = true
    ~ clues = clues + 1
    # ITEM: clock-disc
    -> library
# IMAGE: images/passage-divider.png

* [Inspect the handwriting]
    The ink matches the note in the family records.
    ~ clues = clues + 1
    -> library
+ [Return to the library shelves] -> library


=== journal ===
# IMAGE: images/clawsworth_journal.jpg
Behind a loose row of books, you discover a narrow recess.

Inside is a leather-bound journal, its cover embossed with a crescent moon.

{not has_journal:
    ~ clues = clues + 1
}
~ has_journal = true
# ITEM: clawsworth-journal

The journal is written in Professor Vale's hand.

One passage has been underlined three times:

"The clock is not a clock. It is a lock. The thirteenth hour is the key."

The final page refers to a silver key, a brass disc and "the eye above the house".

# IMAGE: images/passage-divider.png

+ [Read the remaining pages] -> observatory_book
+ [Take the journal to Victoria] -> victoria_interview
+ [Return to the library] -> library


=== observatory_book ===
# IMAGE: images/clawsworth_journal_open.jpg
The journal describes an experiment that went wrong during the fire.

Vale believed that the clock could open a sealed chamber beneath the house. The chamber contained a device designed to preserve a record of the family's history.

He also wrote that the mechanism should never be activated without understanding its purpose.

Reggie gives a low growl.

You close the journal.

Whatever lies beneath Clawsworth Hall, it was never meant to be found by accident.

~ understands_clock = true

# IMAGE: images/passage-divider.png

+ [Investigate the observatory] -> observatory
+ [Return to the library] -> library


// =============================================================================
// THE PORTRAIT GALLERY
// =============================================================================

=== gallery ===
# IMAGE: images/clawsworth_portrait_gallery.jpg
# LOCATION: portrait-gallery

~ visited_gallery = true

The portrait gallery is lined with generations of Clawsworths.

At the far end hangs a large painting of Professor Edmund Vale. Unlike the family portraits, his eyes appear to follow you.

A small plaque beneath it reads:

"To the man who gave us the hour we lost."

# IMAGE: images/passage-divider.png

+ [Examine Vale's portrait] -> ada_portrait
+ [Search the gallery walls] -> gallery_search
+ [Return to the entrance hall] -> entrance_hall


= ada_portrait
# IMAGE: images/clawsworth_vale_portrait.jpg
You examine the frame closely.

A tiny brass catch is hidden behind the lower corner. When you press it, the frame shifts away from the wall.

Behind it is a folded letter.

~ has_examined_portrait = true
{not has_logged_portrait:
    ~ clues = clues + 1
    ~ has_logged_portrait = true
}
~ has_letter = true
# ITEM: vale-letter

The letter is addressed to "the one who comes after me".

It reads:

"If you hear thirteen chimes, do not stop the clock. Finish what I began, or the truth will remain buried."

The signature is Edmund Vale's.

+ [Read the letter again] -> ada_portrait
+ [Show the letter to Victoria] -> victoria_interview
+ [Return to the gallery] -> gallery


=== gallery_search ===
# IMAGE: images/clawsworth_gallery_detail.jpg
Behind one of the smaller portraits, you find a narrow metal plate bearing thirteen numbered marks.

The first twelve are scratched through. The thirteenth remains untouched.

{not has_logged_gallery_plate:
    ~ clues = clues + 1
    ~ has_logged_gallery_plate = true
}
~ has_gallery_plate = true

# IMAGE: images/passage-divider.png

+ [Compare the plate with the clock] -> grandfather_clock
+ [Return to the gallery] -> gallery


// =============================================================================
// EDMUND, ADA AND THE HIDDEN HISTORY
// =============================================================================

=== vale_history ===
# IMAGE: images/professor_edmund_vale.jpg
The surviving records tell a fragmented story.

Professor Edmund Vale designed the observatory mechanism in 1894. He believed it could reveal a hidden record of the house's earliest history.

The experiment ended in a fire. Vale disappeared soon afterwards.

Victoria has always maintained that he was responsible.

But the journal suggests that he may have been trying to prevent something worse.

{learned_vale_truth:
    You have enough evidence to question the official account.
}

# IMAGE: images/passage-divider.png

+ [Search for someone who knew Vale] -> pike_interview
+ [Return to Victoria] -> victoria_interview
+ [Return to the library] -> library


=== pike_interview ===
# IMAGE: images/major_basil_tumblewick.jpg
Major Basil Tumblewick, the hall's unofficial keeper of secrets, is found polishing an already spotless brass telescope.

"Vale?" he says. "Very clever chap. Terrible judge of machinery."

He claims that Vale left behind a second set of notes, entrusted to a young assistant named Ada.

# IMAGE: images/passage-divider.png

+ [Ask where Ada went] -> ada_meeting
+ [Ask about the fire] -> vale_history
+ [Return to the entrance hall] -> entrance_hall


=== ada_meeting ===
# IMAGE: images/ada_wren.jpg
# CHARACTER: ada-wren

A name in the old records leads you to a concealed study.

Inside, a woman stands beside a cabinet of instruments.

"I wondered when someone would come," she says. "The clock has started speaking again."

She introduces herself as Ada Wren, once Vale's assistant.

~ met_ada = true

# IMAGE: images/passage-divider.png

+ [Tell Ada about the journal]
    {not has_trusted_ada:
        ~ trust_ada = trust_ada + 1
        ~ has_trusted_ada = true
    }
    "Then you have found the first half of the truth," Ada says.
    -> ada_notes
+ [Ask what happened to Vale]
    "He was trying to open the chamber when the fire began."
    -> ada_notes
+ [Ask how to stop the clock]
    "Stop it? No. You must decide what it is allowed to reveal."
    -> ada_notes


=== ada_notes ===
# IMAGE: images/ada_wren_notes.jpg
Ada produces a set of diagrams.

"The clock requires three things: the disc, the silver key and the correct sequence. The sequence is written in the journal."

{has_journal:
    Ada studies the journal and nods.
    "Yes. You have the words. Now you need to understand them."
}
{has_clock_disc:
    "You have the disc. That is a good start."
}
{has_silver_key:
    "And the key. Then the mechanism can be reached."
}

# IMAGE: images/passage-divider.png

+ [Ask Ada to accompany you]
    {not has_trusted_ada:
        ~ trust_ada = trust_ada + 1
        ~ has_trusted_ada = true
    }
    ~ helped_edmund = true
    -> observatory
+ [Ask about the missing pages]
    ~ learned_vale_truth = true
    -> reservoir_interview
+ [Return to the entrance hall] -> entrance_hall


// =============================================================================
// THE HIDDEN PASSAGE AND RESERVOIR
// =============================================================================

=== hidden_passage ===
# IMAGE: images/clawsworth_hidden_passage.jpg
Behind the tapestry is a narrow stone passage.

Cold air rises from below. On the wall, someone has scratched a warning:

"Three hands turn the lock. One eye witnesses the truth."

{has_map:
    Your map indicates that this passage leads beneath the eastern wing.
}

# IMAGE: images/passage-divider.png

+ [Follow the passage down] -> reservoir_interview
+ [Return to the staircase] -> staircase


=== reservoir_interview ===
# IMAGE: images/passage-divider.png
# IMAGE: images/clawsworth_reservoir_entry.jpg
The passage descends into the cool, dim space below the Hall.

You can hear water moving somewhere below.

Reggie hesitates at the steps, then continues beside you. His claws scrape against the stone.

-> reservoir


=== reservoir ===
{not visited_reservoir:
    # IMAGE: images/clawsworth_underground_reservoir.jpg
    # LOCATION: reservoir
    The underground reservoir is vast, its vaulted ceiling reflected in black water.

    A stone platform stands at the centre. Three metal sockets are set into its surface.

    One is shaped for a key, one for a disc, and the third resembles an eye.
    ~ visited_reservoir = true
}
{visited_reservoir:
    # IMAGE: images/clawsworth_underground_reservoir.jpg
    # LOCATION: reservoir
    The water shifts beneath the vaulted ceiling. The stone platform remains in the centre, with its three sockets waiting to be understood.
}
{has_silver_key:
    The silver key fits the first socket.
}
{has_clock_disc:
    The brass disc fits the second socket.
}
{has_journal:
    The journal's final page describes the third socket.
}

# IMAGE: images/passage-divider.png

* {has_silver_key and has_clock_disc and has_journal} [Prepare the mechanism] -> observatory_controls
+ [Inspect the platform] -> reservoir_inspect
+ [Return through the passage] -> servants_entrance
+ [Ask Reggie to investigate the far wall] -> reservoir_seam


=== reservoir_inspect ===
{not has_inspected_reservoir:
    You discover a concealed inscription beneath the waterline.
    "Truth without mercy is merely another weapon."
    ~ has_inspected_reservoir = true
    ~ has_read_inscription = true
    ~ has_reservoir_inscription = true
    ~ clues = clues + 1
}
{has_inspected_reservoir:
    You examine the platform again, but the inscription beneath the waterline is the only new detail you can find.
}
~ opened_passage = true
-> reservoir


=== reservoir_seam ===
{not has_found_reservoir_seam:
    Reggie sniffs along the stonework and scratches at a narrow seam.
    You notice a fine gap in the masonry, though it does not open yet.
    ~ has_found_reservoir_seam = true
    ~ opened_passage = true
    ~ clues = clues + 1
}
{has_found_reservoir_seam:
    Reggie checks the narrow seam again, but it remains firmly shut.
}
-> reservoir


// =============================================================================
// THE OBSERVATORY
// =============================================================================

=== observatory ===
# IMAGE: images/clawsworth_observatory.jpg
# LOCATION: observatory

~ visited_observatory = true

The observatory stands above the eastern wing, beneath a glass dome.

A great telescope points towards the bright sky. At its base is a brass mechanism covered in thirteen symbols.

The final symbol is shaped like an open eye.

{has_journal:
    The journal's warning comes back to you: "Seek the eye above the house."
}
{has_map:
    Your map marks this room as the centre of the hidden mechanism.
}

# IMAGE: images/passage-divider.png

+ [Examine the telescope] -> observatory_telescope
+ [Inspect the brass controls] -> observatory_controls
+ [Search for Ada's notes] -> ada_meeting
+ [Return to the entrance hall] -> entrance_hall


=== observatory_telescope ===
# IMAGE: images/clawsworth_telescope.jpg
The telescope is fixed in place.

Through its lens, you see a small silver marker on the distant roof of the western wing.

It aligns with a distinctive feature on the clock face.

{not has_logged_telescope_clue:
    ~ clues = clues + 1
    ~ has_logged_telescope_clue = true
}
~ understands_clock = true

# IMAGE: images/passage-divider.png

+ [Record the alignment] -> observatory
+ [Return to the controls] -> observatory_controls


=== observatory_controls ===
# IMAGE: images/clawsworth_clock_controls.jpg
# CLASS: puzzle

The mechanism contains three controls:

A silver keyhole.

A circular recess for the brass disc.

A lever marked with thirteen symbols.

{has_silver_key:
    The silver key can turn the first control.
}
{has_clock_disc:
    The brass disc can be placed in the second control.
}
{has_journal:
    The journal provides a clue to the correct sequence.
}

{has_tested_controls:
    You have tested at least one control. The mechanism remains ready for further investigation.
}

* {has_silver_key and not has_tested_silver_control} [Turn the silver key]
    ~ has_tested_controls = true
    ~ has_tested_silver_control = true
    ~ clues = clues + 1
    A deep click echoes through the observatory. The first control is engaged.
    -> observatory_controls
* {has_clock_disc and not has_tested_disc_control} [Fit the brass disc]
    ~ has_tested_controls = true
    ~ has_tested_disc_control = true
    ~ clues = clues + 1
    The disc settles into place. Thirteen small lights appear around the dial.
    -> observatory_controls
* {has_journal and has_silver_key and has_clock_disc} [Use the journal to set the sequence]
    ~ understands_clock = true
    ~ solved_riddle = true
    The journal's instructions reveal the sequence: past, present, future.
    The controls are ready.
    -> final_decision
# IMAGE: images/passage-divider.png

+ [Return to the observatory] -> observatory
+ [Return to the reservoir] -> reservoir


// =============================================================================
// REGGIE'S ADVICE AND EVIDENCE
// =============================================================================

=== reggie_advice ===
# IMAGE: images/reggie_in_entrance_hall.jpg
Reggie sits back on his haunches and considers the problem.

~ temp advice_roll = RANDOM(1, 5)
{advice_roll == 1:
    "The trouble with mysteries," Reggie seems to say, "is that humans keep putting clues in places and then acting surprised when someone finds them."
}
{advice_roll == 2:
    Reggie looks towards the staircase, then the floor. His expression suggests that the house has far too many floors and not nearly enough snacks.
}
{advice_roll == 3:
    Reggie gives a thoughtful rumble. You suspect he has spotted something important, although he may simply have heard a wrapper in your pocket.
}
{advice_roll == 4:
    Reggie studies you in silence. You get the distinct impression he is wondering why you keep asking him what he thinks instead of following one of the clues.
}
{advice_roll == 5:
    Reggie turns towards the eastern passage and gives a confident chuff, as if the answer is obvious and everyone else is being terribly slow.
}
{has_fossil:
    Reggie sniffs the fossil fragment in your pocket and sneezes.
    You decide not to interpret this as an expert opinion.
}

# IMAGE: images/passage-divider.png
+ [Follow Reggie's lead] -> hidden_passage
+ [Ask him to check the clock] -> grandfather_clock
+ [Review the evidence so far] -> evidence_summary
+ [Return to investigating] -> entrance_hall


=== evidence_summary ===
# CLASS: journal-entry

You take stock of what you have learned.

Evidence collected: {evidence_score()}.

{evidence_score() == 0:
    You have not yet secured any recorded evidence.
}
{has_brass_key:
    - The brass key.
}
{has_silver_key:
    - The silver key.
}
{has_clock_disc:
    - The brass clock disc.
}
{has_journal:
    - Vale's journal.
}
{has_fossil:
    - The fossil fragment.
}
{has_map:
    - The map of the eastern wing.
}
{has_letter:
    - Vale's letter.
}
{knows_password:
    - The password.
}
{understands_clock:
    - The discovery that the clock is a lock, not simply a timepiece.
}
{solved_riddle:
    - The solution to the clock riddle.
}
{has_boiler_plans:
    - The boiler-room plans showing the mechanism is powered from below the eastern wing.
}
{has_garden_statue_clue:
    - The damaged garden statue and its thirteen-part symbol.
}
{has_gatehouse_note:
    - The gatehouse note: "When the eye looks east, open the road below."
}
{has_reservoir_inscription:
    - The reservoir inscription: "Truth without mercy is merely another weapon."
}
{has_gallery_plate:
    - The gallery plate with thirteen numbered marks.
}
{examined_garden_statues:
    - The garden statues have been examined.
}

Trust earned from your allies: {trust_score()}.
{trust_violet > 0:
    - Miss Violet Pickering: {trust_violet} trust point(s).
}
{trust_edmund > 0:
    - Professor Edmund Vale: {trust_edmund} trust point(s).
}
{trust_ada > 0:
    - Ada Wren: {trust_ada} trust point(s).
}
{trust_score() == 0:
    You have not yet earned trust from any ally.
}

# IMAGE: images/passage-divider.png
+ [Continue the investigation] -> entrance_hall
+ {evidence_score() >= 4} [You have enough evidence to confront the mystery] -> observatory
+ [Ask Reggie for advice] -> reggie_advice


// =============================================================================
// FINAL DECISION
// =============================================================================

=== final_decision ===
# IMAGE: images/clawsworth_thirteenth_hour.jpg
# MUSIC: clockwork_tension

The mechanism begins to move.

Gears turn beneath the floor. The observatory dome trembles as the telescope rotates towards a marker on the eastern horizon.

Ada's voice echoes from the stairwell.

"Once you start it, you must decide what the truth is worth."

Reggie stands between you and the controls.

The journal, the letter and the records all point to the same conclusion: Vale's device was built to reveal the sealed history of Clawsworth Hall.

But the truth could damage the family, expose old crimes, or release information that was hidden for a reason.

{trust_score() >= 3:
    Ada trusts you enough to stand beside you.
}
{evidence_score() >= 5:
    You have gathered enough evidence to understand most of Vale's work.
}
{not has_letter:
    Without Vale's letter, you cannot be certain what he intended.
}

* {has_letter and has_journal and evidence_score() >= 5} [Release the complete record] -> ending_release
* {trust_score() >= 2 and understands_clock} [Rescue the truth, but keep the mechanism contained] -> ending_rescue
* {has_tested_controls} [Destroy the mechanism before it activates] -> ending_destroy
# IMAGE: images/passage-divider.png

+ [Review the evidence once more] -> evidence_summary
+ [Ask Reggie to make the final inspection] -> reggie_final_inspection


=== reggie_final_inspection ===
# IMAGE: images/reggie_observes_clock.jpg
Reggie approaches the mechanism.

He sniffs the brass disc, examines the silver keyhole and then places one claw gently against the lever.

A faint click answers him.

The thirteenth symbol illuminates.

You realise the mechanism is waiting for a final action, not a password.

Reggie steps back and looks at you.

For once, he offers no opinion.

# IMAGE: images/passage-divider.png

+ [Return to the final decision] -> final_decision
+ [Review the evidence once more] -> evidence_summary


// =============================================================================
// ENDINGS
// =============================================================================

=== ending_release ===
~ did_release_record = true
# IMAGE: images/clawsworth_record_revealed.jpg
# ENDING: truth-revealed
# MUSIC: resolution

You turn the final control.

The mechanism opens with a sound like a great door moving beneath the earth.

Inside the chamber is a collection of documents, diagrams and recordings preserved by Vale.

His work was not designed to control time. It was designed to preserve the truth about the people who had lived at Clawsworth Hall.

The fire had been an attempt to destroy the record.

You bring the documents into the light.

Lady Victoria reads the first page in silence. At last, she closes the journal.

"My family has spent generations hiding this," she says.

"Then perhaps it is time to stop," you reply.

Reggie gives a satisfied rumble. He has always believed that secrets are best kept in well-labelled boxes, preferably with a biscuit tin nearby.

The thirteenth hour passes.

For the first time in generations, the clock begins to keep ordinary time.

-> closing_beat


=== ending_rescue ===
~ did_preserve_truth = true
# IMAGE: images/clawsworth_chamber_sealed.jpg
# ENDING: truth-preserved
# MUSIC: reflective

You turn the controls carefully, following the sequence in Vale's journal.

The mechanism opens just far enough to reveal the chamber.

You recover the most important documents, then close the mechanism before the entire system can activate.

The truth is preserved, but not released indiscriminately.

Ada agrees to help catalogue the documents. Victoria reluctantly accepts that the official history must be reconsidered.

Reggie inspects the sealed chamber and gives a low, approving rumble.

"You prefer a compromise?" you ask.

Reggie turns away. He has no objection to compromise, provided it does not involve compromising his dinner.

The clock falls silent.

The mystery is not entirely over, but the house is safe for now.

-> closing_beat


=== ending_destroy ===
~ did_destroy_mechanism = true
# IMAGE: images/clawsworth_clock_destroyed.jpg
# ENDING: mechanism-destroyed
# MUSIC: sombre

You pull the emergency lever.

The mechanism shudders. The brass disc cracks, and the clock's internal gears grind to a halt.

The chamber remains sealed.

You have prevented the device from activating, but the documents and answers remain beyond your reach.

Victoria is relieved. Ada is disappointed. Neither pretends that the mystery has been solved.

Reggie examines the ruined controls.

"Sometimes," you say, "the safest answer is not the most satisfying one."

Reggie gives a small snort.

You suspect he would have preferred to keep the brass disc as a souvenir.

The thirteenth hour ends, but the truth beneath Clawsworth Hall remains hidden.

-> closing_beat


// =============================================================================
// CLOSING BEAT
// Shared by all three endings. Simon decided on 18 December 2026 that the
// endings should hint that more adventures are coming soon, without naming
// any specific sequel; ending specific hooks are deferred until the
// follow-on adventures exist. See ending-hooks.md.
// =============================================================================

=== closing_beat ===
# CLASS: epilogue

But Clawsworth Hall has kept its secrets for a hundred years, and one evening was never going to be enough to finish with them.

Reggie is already looking forward to whatever comes next. He has, he informs you, kept the rest of the season free.

More adventures are coming soon.

-> ending_report


=== ending_report ===
# CLASS: epilogue

## THE END

Your investigation has reached its conclusion.

Final evidence score: {evidence_score()}.

Final trust score: {trust_score()}.

Turns taken: {TURNS()}.

{evidence_score() >= 7:
    Your investigation was thorough. Few details escaped your attention.
- else:
    There are still unanswered questions in the history of Clawsworth Hall.
}

{trust_score() >= 3:
    You earned the confidence of those who could help you.
- else:
    You relied mainly on your own judgement.
}

{did_release_record:
    The complete record has been released.
}

{did_preserve_truth:
    The truth has been preserved under careful protection.
}

{did_destroy_mechanism:
    The mechanism has been destroyed, leaving the mystery unresolved.
}

Reggie walks beside you as you leave Clawsworth Hall.

Behind you, the clock begins to tick.

Once.

Twice.

Then, very quietly, a thirteenth time.

-> END


// =============================================================================
// REUSABLE INK FUNCTIONS
// These functions calculate values. They do not offer choices or divert flow.
// =============================================================================

=== function trust_score() ===
~ return trust_violet + trust_edmund + trust_ada


=== function evidence_score() ===
~ temp score = 0

{has_brass_key:
    ~ score = score + 1
}
{has_silver_key:
    ~ score = score + 1
}
{has_clock_disc:
    ~ score = score + 1
}
{has_journal:
    ~ score = score + 1
}
{has_fossil:
    ~ score = score + 1
}
{has_map:
    ~ score = score + 1
}
{has_letter:
    ~ score = score + 1
}
{knows_password:
    ~ score = score + 1
}
{understands_clock:
    ~ score = score + 1
}
{solved_riddle:
    ~ score = score + 1
}
{has_seen_blueprint:
    ~ score = score + 1
}

~ return score


=== function clock_readiness() ===
{
- has_silver_key and has_clock_disc and has_journal and understands_clock:
    ~ return 3
- has_silver_key and has_clock_disc:
    ~ return 2
- has_silver_key or has_clock_disc:
    ~ return 1
- else:
    ~ return 0
}
