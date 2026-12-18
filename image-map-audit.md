# Reggie Inky image map audit

Date: 18 December 2026
Scope: plugin version 1.2.1, admin image assignment flow end to end.
Method: local code inspection of `plugin/reggie-inky/reggie-inky.php`,
`js/reggie-inky.js` and `js/reggie-inky-admin.js`, the compiled
`story.json`, and the stub harnesses in `tests-v120/`. No live site was
touched. There is no PHP binary in this environment, so PHP changes
were reviewed line by line rather than executed; the Node player tests
were run.

## The live evidence being explained

Run A: an image assigned to `passage-divider.png` saved, and after a
restart the assigned image appeared in the story in place of the
divider. The pipeline can work.

Run B: a different image assigned to the same placeholder saved and
showed as assigned, but the preview still showed the original divider
after reload, continue, restart and start again. Afterwards the
assignment had vanished from the admin page (0 assigned) without a
deliberate removal at that point. On a retest the assignment persisted
across an immediate reload of the admin page and was then removed
deliberately, ending clean.

## What was checked and proved sound

1. **Key matching is consistent end to end.** This was the first
   suspect and it is not the fault. The compiled story carries tags as
   `"^IMAGE: images/passage-divider.png"`. The admin parser
   (`reggie_inky_story_images`, reggie-inky.php line 76) reduces each
   tag path to its basename. The save handler basenames the submitted
   placeholder names again before storing. The player map
   (`reggie_inky_player_image_map`, line 131) is keyed by those stored
   names. The player JS `parseImageTag` also returns the basename of
   the tag path, and the lookup is `config.imageMap[basename]`.
   Basenames everywhere; no prefix mismatch exists.
2. **There is exactly one writer of the option.** A search of the
   plugin finds a single `update_option` call for
   `reggie_inky_image_map`, in the save handler (line 365). Nothing
   else in the plugin can change or clear assignments.
3. **Nonce and capability handling are correct.** The handler refuses
   without `manage_options` and without a valid
   `check_admin_referer('reggie_inky_images')`, and only accepts
   placeholder names the story actually uses.
4. **The "missing large image size" theory does not hold.** The
   player map asks for the `large` size (line 143). WordPress core
   falls back to the original image URL when a size was not generated
   for an attachment; `wp_get_attachment_image_url` returns false
   only when the attachment has no image at all (deleted, or not an
   image). In that case the code silently drops the entry, which is
   correct behaviour, and the admin page would show "(image not
   found)" for that row rather than a thumbnail. Run B showed the
   assignment as a normal assigned image, so the attachment was valid
   and the map entry will have been built.

## Finding A: assignment saves but does not render in the player

**Proved code contributor: image URLs were baked into the saved game.**
In the pre-fix player, `advance()` resolved each image tag to a full
URL at the moment the passage was first reached and stored that URL
in the history entry. `resume()` replayed the stored entries
verbatim. Consequences:

- Choosing **Continue** after changing an assignment showed the old
  image for every passage already visited. Only passages reached
  after resuming, or a full restart, picked up the new assignment.
- The divider appears 43 times and is reached early, so most of what
  a tester sees after Continue is replayed history with old URLs.

Run B's sequence (reload, continue, then restart attempts) fits
this. It also fits that the restart route was compromised at the
time: the earlier site test on the cloned page found the toolbar
Restart button present but not visible or usable in that page
layout, and Start again is only offered on the resume prompt. A
tester can honestly work through reload, continue and what looks
like a restart and still mostly see replayed history. Run A, by
contrast, was a first assignment tested with a restart on a fresh
history, so it showed the new image.

**Fixed.** History entries now store the placeholder filename, and
the URL is resolved at render time from the current config
(`imageSrc()` in js/reggie-inky.js, lines 177 to 183; entries created
at line 158, rendered at line 201). A resumed game now shows the
current assignment everywhere. Entries saved by the older player,
which carry a ready made `src`, still render via a fallback.

**Remaining possibility, not provable locally: a stale copy of the
page.** The player config, including the image map, is embedded in
the page HTML (`data-reggie-inky-config`). If the preview page was
served from a page cache (host cache or a caching plugin) captured
before the assignment changed, the player receives the old map no
matter what the option holds, and even a genuine restart shows the
old image. Code inspection can neither prove nor exclude this on
the live install. The retest protocol below removes this variable.

## Finding B: an assignment disappears

Because there is only one writer of the option, an assignment can
only disappear if the save handler runs again with a form in which
that placeholder's row carries ID 0 (or the row is missing). The
handler rebuilds the story's **entire** map from the submitted rows
and overwrites the stored entry, deleting the story's entry
altogether when the rebuilt map is empty. Two proved design
weaknesses made that easy to trigger by accident:

1. **No stale form protection (now fixed).** The form is a snapshot
   of the assignments at render time, but nothing checked that the
   snapshot was still current at save time. A copy of the story
   page rendered before an assignment was made, left open in a
   second tab, restored by the back button, or simply kept open
   across another save, would, when its Save button was eventually
   clicked for any reason, silently restore the older state,
   including wiping assignments made since. This is the most likely
   mechanism for Run B: during a confused retest with admin and
   preview tabs open, a stale form save is entirely plausible, and
   the retest behaviour (persisted across an immediate reload, then
   removed deliberately, ending clean) is consistent with saves
   behaving normally once only current forms were in play.
2. **The Remove assignment button arms a hidden change.** In
   js/reggie-inky-admin.js (line 41) the clear button sets the row's
   hidden ID input to 0 and changes a small source label, but it
   leaves the thumbnail of the assigned image on screen. The row
   still looks assigned. The removal only takes effect at the next
   Save of that form, whenever that happens and whatever the Save
   was "for". A tester could click it while exploring, see the
   image still there, and later save the form for an unrelated
   reason, at which point the assignment disappears, honestly
   reported as "removed without me removing it at that point".

**Fixed, for weakness 1.** The admin form now carries a fingerprint
of the assignments as rendered (`reggie_inky_assignments_stamp`,
line 118), and the save handler compares it with the fingerprint of
the stored assignments before saving. A stale or stamp-less form is
refused, the option is untouched, and the admin page shows a warning
notice asking for a reload. Deliberate removals from a current form
still work exactly as before. Weakness 2 is documented here rather
than changed: the clear button's behaviour is visible in the source
label once clicked, and changing the picker interaction was outside
this audit's fix scope. It is worth a small follow-up: clear the
thumbnail as well when Remove is clicked, so the row's state is
unmistakable.

A third possibility, a stale read of the option through a persistent
object cache on the host making the admin page *show* 0 assigned
while the database held the value, cannot be excluded from here,
but it explains a display only; the later clean retest and the
working deliberate removal fit the stale form explanation better.

## Fixes made (version stays 1.2.1)

1. `js/reggie-inky.js`: history image entries store the placeholder
   filename; URLs are resolved at render time from the current
   config; legacy saved entries with a baked `src` still render.
2. `reggie-inky.php`: stale form guard in
   `reggie_inky_handle_image_save` using
   `reggie_inky_assignments_stamp`, a hidden stamp field in the
   admin form, and a warning notice when a stale save is refused.
3. `tests-v120/test-player-images.js`: new scenario 4, resume with
   an assignment made between visits. It fails against the pre-fix
   player behaviour (replayed image keeps the folder URL) and passes
   now. All 20 Node checks pass, and `node --check` is clean on both
   player and admin JS.
4. `tests-v120/test-php-harness.php`: new checks for the stale form
   guard (stale form refused, stored assignment survives, stamp-less
   form refused, deliberate removal from a current form still works,
   other assignments survive). The existing save test now submits
   the required stamp. Also corrected: the harness version check
   still expected 1.2.0 and would have failed against the current
   plugin; it now expects 1.2.1. The harness could not be executed
   here (no PHP binary); it was updated carefully against the code
   and should be run wherever PHP is available before the next
   release.

## Clean live retest protocol

To get an unambiguous result next time:

1. Use one browser, one admin tab for the story page. Close any
   other copies of that page. Reload the admin story page fresh
   before assigning, so the form is current.
2. Note the attachment ID the picker assigns (the row label shows
   it). Save, then reload the admin story page as a fresh GET and
   confirm the assignment and the assigned count survive the reload.
3. Defeat page caching on the preview: open the preview in a new
   tab, hard reload, and if the host cache is suspect add a dummy
   query string (for example `&ri_check=1`) or purge the page cache
   first. View the page source and search for the placeholder
   filename: the embedded config should contain it with the uploads
   URL. That one check separates "option and config correct" from
   everything downstream.
4. Defeat saved game history: in the preview, clear the site's
   local storage for the site (or use a private window), then load
   the preview. Play from the start and check the first divider.
   Then also test Continue on a normal window: with the render time
   resolution fix, a resumed game should now show the new image too.
5. Change the assignment to a second, visibly different image and
   repeat steps 2 to 4. If the admin reload in step 2 keeps the
   assignment and the page source in step 3 shows the new URL, any
   remaining wrong image in the player is a browser or page cache
   artefact, not the plugin.
