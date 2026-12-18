# Ink features survey: what the codeset offers that Reggie is not using yet

Date: 18 December 2026
Scope: Reggie and the Thirteenth Hour, Version 13, and the Reggie Inky WordPress plugin.
Research and reading only. Nothing in the story or the plugin has been changed.

## What Version 13 uses now

So the gaps below are in context, the story already uses a solid core of Ink:

- 58 knots with diverts, sticky and once-only choices, and conditions on choices.
- 63 global variables, mostly yes or no flags (has, visited, met) plus counters for clues and trust.
- Three functions: trust_score, evidence_score and clock_readiness.
- Inline conditional text in 67 places, and RANDOM once, for Reggie's advice in the entrance hall.
- Tags: IMAGE (92) and CLASS (5), which the plugin handles, plus MUSIC (7), LOCATION (14), ITEM (10), CHARACTER (3) and ENDING (3), which the plugin currently ignores. The author's note in the story header says those extra tags are labels for a future game interface. That future interface is the opportunity in items 1 and 2 below.

## Worthwhile candidates

1. **Music and sound effects: make the MUSIC tags real (AUDIO and AUDIOLOOP in the standard template)**
   - What it does: the standard Inky web template plays a sound once for `# AUDIO: file` and loops background music for `# AUDIOLOOP: file`. Our plugin handles neither, and it also ignores the story's own MUSIC tags.
   - Why it fits Reggie: the story is already wired for it. Seven MUSIC tags name the mood at each stage (mystery_theme at the gates, clockwork_tension at the final sequence, then resolution, reflective or sombre at the three endings). One-off sounds suggest themselves, a clock chime at the thirteenth hour above all.
   - Story effort: none for the music, the tags are placed. A few SFX tags added where a sound is wanted.
   - Plugin effort: small to moderate. Read the MUSIC tag, map the mood name to a music file in an audio folder, loop it quietly, crossfade on change, and add a mute button. Browsers will not play audio until the visitor clicks something, so the music would start on the first choice click, which is natural here.
   - The real cost: the music and sound files do not exist yet and would need sourcing or making, with the rights to use them on the site.
   - Recommendation: yes. This is the single biggest atmosphere win available, and the story has been waiting for it since it was written.

2. **A story panel driven by the tags the story already emits (LOCATION, ITEM, CHARACTER, ENDING)**
   - What it does: the plugin reads tags it currently throws away and shows them as a light game interface around the text.
   - LOCATION (14 tags): a small "You are at: The Glasshouse" line that updates as the player moves. Cheap and genuinely helpful in a hub and spoke adventure.
   - ITEM (10 tags): each tag marks a pickup (silver key, brass disc, journal and so on). The plugin could keep a simple "In your satchel" list, which saves players re-reading the evidence summary to remember what they are carrying.
   - CHARACTER (3 tags): fired when Lady Victoria, Professor Fossil and Ada Wren are introduced. The plugin could show the character's portrait beside the text at that moment, using images it already has.
   - ENDING (3 tags): show an ending badge ("Ending found: The Truth Revealed") and remember in the browser which endings that player has found, so the closing beat can honestly say "1 of 3 endings found" and nudge a replay. This pairs well with the coming soon close already added.
   - Story effort: none. Every one of these tags is already in the text.
   - Plugin effort: moderate, and it can be staged. The LOCATION line and the ENDING badge are quick. The satchel list is the biggest piece. Separately, inkjs lets the plugin read story variables and call the story's own functions (for example EvaluateFunction on evidence_score), but the tags alone cover most of the value more simply.
   - Recommendation: yes, staged. LOCATION and ENDING first, satchel when time allows.

3. **LINK and LINKOPEN tags: links out of the story**
   - What it does: standard template tags. `# LINK: url` sends the player to a page, `# LINKOPEN: url` opens it in a new tab so the story stays open behind it.
   - Why it fits Reggie: natural moments exist. An ending could link to the matching magazine issue, a character introduction could link to that character's page, and the credits could link to Cosplay Allstars. The next adventure case is already covered by the plugin's next_url shortcode option, so this is for the smaller, in story moments.
   - Story effort: a tag wherever a link is wanted.
   - Plugin effort: very small, a few lines alongside the existing IMAGE and CLASS handling.
   - Recommendation: yes. Cheap, occasionally delightful, no downside.

4. **CLEAR tag at chapter and ending breaks**
   - What it does: `# CLEAR` wipes the accumulated text from the page at that point, so what follows starts on a clean screen.
   - Why it fits Reggie: the final sequence and the endings currently land at the bottom of a very long scroll. A clear just before an ending would give it the weight of a final page. The standard template also has a `# RESTART` tag, but the plugin already has a Restart button, so that half is optional.
   - Story effort: two or three tags placed with care.
   - Plugin effort: small.
   - Recommendation: yes for CLEAR at the ending breaks. Skip the RESTART tag, the button does the job.

5. **Shuffle and cycle alternatives for repeat visit flavour**
   - What it does: Ink can vary text by itself. `{ ~line one|line two|line three }` picks at random each time, `{ &line one|line two }` cycles in order, and a sequence can play lines in turn then settle on the last one.
   - Why it fits Reggie: the adventure leans on sticky choices and repeat visits to the same hubs, and the descriptions are the same on every visit. The clearest example is Reggie's advice in the entrance hall, which currently rolls RANDOM(1, 5) into a temporary variable and runs five separate conditional blocks to pick one of five lines. A shuffle block does the same job in a few lines and is far easier to add to later. Short varied return lines at the fountain, the drive and the other hubs would make re-exploring feel alive.
   - Story effort: small and local, a passage at a time. No structural change.
   - Plugin effort: none at all.
   - Recommendation: yes, targeted at the advice knot and hub return lines. Not a rewrite of every description.

6. **INCLUDE files, ready for the next adventures**
   - What it does: an Ink story can be split across files, with `INCLUDE` pulling shared passages into each story that needs them.
   - Why it fits Reggie: not a Version 13 issue. It matters the moment a second adventure reuses Reggie's advice, the evidence summary pattern, or set piece passages for the regular cast. Without INCLUDE, those get copied and pasted, and then drift apart as fixes are made to one copy only.
   - Story effort: a tidy up at the start of writing adventure two, not a retrofit now.
   - Plugin effort: none. The compiler output is still one JSON file per story.
   - Recommendation: yes, adopted when the next adventure is written.

7. **BACKGROUND tag: possible, low priority**
   - What it does: the standard template swaps the page background image for `# BACKGROUND: file`.
   - Why it might fit: a full backdrop per location could look lovely at the Hall. Against that, the story already illustrates scenes inline with IMAGE, and a plugin background has to fight the WordPress theme for space and readability.
   - Recommendation: an experiment only if Simon fancies it after items 1 and 2. Not needed.

## Looked at, would not bother

- **Lists (LIST):** Ink's proper inventory and state system. Powerful, but the 63 yes or no flags plus the ITEM tags already do this job at this scale. Converting would be a large rewrite with no visible gain for players.
- **Threads:** weave parallel strands into a single knot. The adventure is hub and spoke; threads would make the flow harder to follow and harder to test for no benefit.
- **Tunnels:** reusable passages that return to where they were called from. The story's repeated sections are hub knots reached by ordinary diverts, which already work and are easier to read in Inky.
- **External functions (EXTERNAL):** let the story call out to the web page, for analytics, forms or scores stored server side. Nothing in a cosy Clawsworth adventure needs to phone home. The useful direction is the plugin reading the story (item 2), not the story calling the page.
- **Knot parameters and heavier function use:** the three scoring functions cover what this story needs. Parameterised knots pay off in much more procedural stories.
- **SEED_RANDOM and TURNS_SINCE:** testing and pacing tools. TURNS already appears once, in the end report, and no plot point needs turn counting.
- **Global tags `# theme: dark` and `# author:`:** these belong to the standalone Inky web template. Inside WordPress the site theme owns the look, so they would do nothing here.
- **Dynamic tags (new in recent Ink versions):** tags built from variable values at runtime. Clever, but there is no Reggie problem it solves that the fixed tags in item 2 do not.

## Suggested order, if Simon wants to proceed

1. Item 2, first stage: LOCATION line and ENDING badge with endings remembered. Pure plugin work, no story change, no new assets needed.
2. Item 3 and item 4 together: LINK, LINKOPEN and CLEAR support in the plugin, then a light story pass to place a few tags.
3. Item 5: shuffle pass on the advice knot and hub returns, next time the story is edited anyway.
4. Item 1: music and sound, once audio files exist. Biggest win, but it waits on assets, not code.
5. Item 6: INCLUDE, at the start of the next adventure.
