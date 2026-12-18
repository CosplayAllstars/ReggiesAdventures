# Reggie's Adventures: Ink stories in WordPress

A small WordPress plugin that plays interactive stories written in [Ink](https://www.inklestudios.com/ink/) natively inside a WordPress page, with no iframe, plus the first story written for it: **Reggie and the Thirteenth Hour**, a Clawsworth Hall adventure starring Reggie the Raptor.

Most Ink stories are published as standalone web pages. This project takes a different route: the story is compiled to a single story file, and the plugin reads that file and renders the story as part of the page itself, in the site's own styling, with save and resume. Updating a story means replacing one file. Nothing else changes.

## What is in this repo

- `plugin/reggie-inky/` - the WordPress plugin. Install it, add the `[reggie_inky]` shortcode to a page, and it plays the story file shipped with it.
- `v13/` - the Version 13 source of Reggie and the Thirteenth Hour (the `.ink` file), its compiled `story.json`, the test harness used to prove it, and the working notes.

## Not limited to one story

The plugin is a library player, not a one story shell:

- The shortcode accepts a `story` attribute, so one site can host many adventures, one page per adventure.
- Each story keeps its own save slot, so adventures never overwrite each other's progress.
- The shortcode accepts `next_url` and `next_title` attributes. When a story ends, it can offer a "continue to the next adventure" link, so separate stories can be chained into one continuing journey.
- Three presentations, chosen per page with shortcode attributes: flow (the default, a growing transcript down the page), panel (`panel="600"`, the transcript held in a fixed height scrolling panel), and stage (`mode="stage"`, only the current passage on show, fading to the next when a choice is followed, its text typing in at a speed the reader picks in the toolbar). The story file and saved games are the same in all three.

## Fork it and make it yours

The plugin code is released under the MIT licence (see `LICENSE`). Fork it, rebrand it, and put your own stories in it. That is what it is for.

The Reggie story text, characters and artwork in this repo are copyright Simon Wells and are not covered by the MIT licence. If you fork the player, write your own adventure to go in it.

## Credits

- Ink, the narrative scripting language, and Inky, its editor, are by [inkle](https://www.inklestudios.com/ink/). This project exists because Ink is open and generous.
- The plugin bundles the inkjs runtime, which is MIT licensed: https://github.com/y-lohse/inkjs
- Reggie the Raptor lives at https://reggietheraptor.co.uk/
