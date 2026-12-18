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
   story still plays. You can also assign images from the WordPress
   Media Library instead, see "Managing story images" below.

## Managing story images

There is a **Reggie Inky** page in the WordPress admin menu. It lists
every story file in the plugin folder. Choose a story and the page
reads that story's compiled file and lists every image placeholder the
story uses, with a note of how many times each one appears (the
passage divider in the Thirteenth Hour, for example, appears 43 times).

For each placeholder you can:

- Upload a new image, or choose one from the Media Library.
- See the image currently in effect, and whether it comes from the
  Media Library or the plugin `images/` folder.
- Remove the assignment to go back to the plugin folder file.

Assignments are saved per story in a WordPress option, so different
adventures can use different images for the same placeholder filename.

When the player shows an image, it resolves the placeholder filename
in this order:

1. The image assigned to that story and placeholder in the admin page
   (the Media Library image, large size).
2. The file of the same name in the plugin `images/` folder.

If neither exists, the image is skipped and the story plays on.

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

The shortcode works with no options at all. Five optional attributes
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

- `panel` - a height in pixels, as a plain positive integer, for
  example `panel="600"`. With it, the story and choices are held in a
  panel of that height that scrolls inside the player itself, instead
  of the story growing down the page. This reproduces a fixed height
  story box, like the one the old iframe page used, without any page
  level CSS. The Restart toolbar sits above the scrolling area, so it
  is always in reach, and the save and resume prompt appears at the
  top of the panel. Anything that is not a plain positive integer
  (`600px`, `50%`, `0`, text) is ignored and the player behaves as if
  the attribute was not there. Leave it off entirely and the story
  grows in the normal page flow, as before.

  ```
  [reggie_inky panel="600"]
  ```

- `mode` - the presentation. There are three:

  - **Flow** (the default, no `mode` attribute): the story is a
    growing transcript in the normal page flow. Every passage is
    added under the last and the page scrolls to keep up.
  - **Panel** (`panel="600"`, see above): the transcript is held in
    a fixed height panel that scrolls inside the player.
  - **Stage** (`mode="stage"`): only the current passage is on
    show. Following a choice fades the old passage out and the new
    one in, and the view returns to the top of the player, so there
    is no scrolling through earlier passages at all. This is the
    presentation polished Ink apps use. The new passage's text then
    types in, typewriter style, and its choices appear when the
    typing finishes; clicking the story area finishes the typing at
    once. A Text speed control in the toolbar offers Instant,
    Steady (about 25ms a character) and Brisk (about 10ms), with
    long passages accelerated so no passage takes more than about
    six seconds to type. The reader's choice is remembered across
    stories, and readers whose devices prefer reduced motion get
    Instant and no fade unless they have chosen a speed themselves.

  ```
  [reggie_inky mode="stage"]
  ```

  The presentation is only about display. The story file and the
  saved game are identical in all three, and a game saved in one
  presentation resumes happily in another. If a valid `panel`
  attribute is given as well as `mode="stage"`, panel mode wins
  and the `mode` attribute is ignored.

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
- Images from the story's `# IMAGE:` tags, shown inline. An image
  assigned in the Reggie Inky admin page wins over the plugin
  `images/` folder file of the same name.
- A Restart button. The toolbar holding it is sticky, so if the
  story is played inside a height constrained container that scrolls
  internally, or the page itself is long, the button stays visible
  at the top of the scrolling area rather than scrolling away with
  the first passages. In panel mode (see `panel` above) the toolbar
  sits above the panel's own scrolling area instead.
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
- `js/reggie-inky-admin.js` - the Media Library picker on the admin
  image page.
- `css/reggie-inky.css` - plain styling that inherits the theme.
- `images/` - story images, by filename.

## Changes

- **1.3.0** - Added a third presentation, stage mode
  (`[reggie_inky mode="stage"]`). Only the current passage is shown;
  following a choice fades the old passage out and the new one in,
  and the view returns to the top of the player. The passage's text
  then types in, typewriter style, with a Text speed control in the
  toolbar (Instant, Steady, Brisk) whose choice is remembered across
  stories; clicking the story area completes the typing at once,
  and no passage takes more than about six seconds to type however
  long it is. The stage area has a min-height of 340px so the page
  does not jump between short and long passages, and visitors who
  prefer reduced motion get Instant and no fade unless they have
  chosen a speed themselves. Saved games stay compatible across all
  three presentations: the full history is still saved, and the
  player also records where the current passage starts in it. Flow
  and panel modes behave exactly as before.
- **1.2.1** - Fixed the sticky toolbar painting a pale, near white
  strip on dark themed sites. The toolbar background used the Canvas
  system colour, which follows the visitor's browser colour scheme
  rather than the site theme, so the theme's light status text was
  barely readable on it. The background is now a translucent tint
  mixed from the theme's own text colour, with a backdrop blur, and
  in panel mode the toolbar has no background at all. The toolbar now
  reads clearly on dark and light themes.

## Licence

Plugin code: GPL-2.0-or-later. The bundled inkjs runtime is MIT licensed;
see the header of `js/ink.js` and https://github.com/y-lohse/inkjs.
