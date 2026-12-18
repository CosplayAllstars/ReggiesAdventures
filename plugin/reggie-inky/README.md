# Reggie Inky

A small WordPress plugin that plays the interactive adventure
**Reggie and the Thirteenth Hour** inside a page, using the
[Ink](https://www.inklestudios.com/ink/) story engine (inkjs runtime).
No iframe: the story renders as part of the page, in the site theme,
with save and resume on the player's own device.

## Install

1. Copy the `reggie-inky` folder into `wp-content/plugins/`
   (or zip the folder and upload it under Plugins, Add New, Upload Plugin).
2. Activate **Reggie Inky** in the WordPress admin.
3. Put the shortcode on the adventure page:

   ```
   [reggie_inky]
   ```

   That replaces the old HTML block that held the Inky iframe.

4. Put the story images in the plugin `images/` folder. The story refers
   to them by filename, for example `images/clawsworth_fountain.jpg`
   in the Ink source is served from `images/clawsworth_fountain.jpg`
   in this plugin. Any image that is missing is simply skipped, the
   story still plays.

## Updating the story

The story itself is one file: `story.json` in the plugin folder.
It is compiled from the Ink source
(`Reggie_and_the_Thirteenth_Hour_Version_13.ink` for the current release).

To publish a story update:

1. Edit the `.ink` source.
2. Compile it to JSON (Inky export, or the inkjs compiler).
3. Replace `story.json` in the plugin folder with the new file.

No plugin code changes are needed for a story update. If the story
version changes, also update `REGGIE_INKY_STORY_VERSION` in
`reggie-inky.php`, which gives saved games a fresh slot so an old save
cannot clash with a new story. Saved games are kept per story file as
well (see below), so different adventures never share a slot.

## Shortcode options

The shortcode works with no options at all. Three optional attributes
cover everything else:

- `story` - which story file to play, a plain filename in the plugin
  folder. Defaults to `story.json`.

  ```
  [reggie_inky story="the-second-adventure.json"]
  ```

- `next_url` - the page of the next adventure. When the story reaches
  its end, the player is shown a clear link to that page. Leave it off
  and nothing extra appears at the end.

- `next_title` - the text of that link. Defaults to
  "Continue to the next adventure" when only `next_url` is given.

Example, the first adventure pointing onward to its sequel:

```
[reggie_inky story="thirteenth-hour.json" next_url="https://reggietheraptor.co.uk/adventures/the-second-adventure/" next_title="Continue to The Second Adventure"]
```

## Running a library of adventures

The plugin is not limited to one story. To run several adventures on
one site:

1. Compile each adventure to its own JSON file and put them all in the
   plugin folder, for example `thirteenth-hour.json`,
   `the-second-adventure.json`.
2. Give each adventure its own WordPress page, with the shortcode for
   its story file on it:

   ```
   [reggie_inky story="the-second-adventure.json"]
   ```

3. Link the adventures together with `next_url` (and `next_title`) on
   each page except the last one, so a player who finishes one is
   offered the next.

Save and resume is per story: the save slot in the player's browser
includes the story filename and the story version, so progress in one
adventure never overwrites progress in another, and a player can have
several adventures on the go at once.

Pointing an ending onward later is easy. An adventure does not need a
sequel to exist before it is published. When the follow-on adventure is
ready and has its own page, simply edit the earlier adventure's page
and add `next_url` (and `next_title` if you want custom wording) to its
shortcode. No story recompile and no plugin change is needed.

## What players get

- Story text and choices rendered in the page, mobile friendly.
- Images from the story's `# IMAGE:` tags, shown inline.
- A Restart button.
- Save and resume: progress is kept in the player's browser
  (localStorage), and returning players are offered
  "Continue where I left off" or "Start again". Each story file has
  its own save slot.
- If the page's shortcode sets `next_url`, a link onward to the next
  adventure when the story ends.

## Files

- `reggie-inky.php` - plugin header and the `[reggie_inky]` shortcode.
- `story.json` - the compiled Ink story. Replace this to update the story.
  Further compiled adventure files can sit alongside it in the same
  folder, each played by its own page and shortcode.
- `js/ink.js` - the inkjs browser runtime (MIT licensed, by inkle).
- `js/reggie-inky.js` - the player.
- `css/reggie-inky.css` - plain styling that inherits the theme.
- `images/` - story images, by filename.

## Licence

Plugin code: GPL-2.0-or-later. The bundled inkjs runtime is MIT licensed;
see the header of `js/ink.js` and https://github.com/y-lohse/inkjs.
