<?php
/**
 * Plugin Name:       Reggie Inky
 * Description:       Plays the "Reggie and the Thirteenth Hour" interactive adventure in a page, using the Ink story file shipped with the plugin. Place the [reggie_inky] shortcode on any page. Story images can be assigned per story under Reggie Inky in the admin menu.
 * Version:           1.3.0
 * Author:            Simon Wells (K2Joom) and Reggie
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * Text Domain:       reggie-inky
 */

if (!defined('ABSPATH')) {
    exit;
}

define('REGGIE_INKY_VERSION', '1.3.0');
define('REGGIE_INKY_STORY_VERSION', '13');
define('REGGIE_INKY_DIR', plugin_dir_path(__FILE__));
define('REGGIE_INKY_URL', plugin_dir_url(__FILE__));
define('REGGIE_INKY_IMAGE_OPTION', 'reggie_inky_image_map');

/**
 * Register the player scripts and style. They are only enqueued on pages
 * that actually use the shortcode, so the rest of the site stays light.
 */
function reggie_inky_register_assets() {
    wp_register_script(
        'reggie-inky-runtime',
        REGGIE_INKY_URL . 'js/ink.js',
        array(),
        REGGIE_INKY_VERSION,
        true
    );
    wp_register_script(
        'reggie-inky-player',
        REGGIE_INKY_URL . 'js/reggie-inky.js',
        array('reggie-inky-runtime'),
        REGGIE_INKY_VERSION,
        true
    );
    wp_register_style(
        'reggie-inky-style',
        REGGIE_INKY_URL . 'css/reggie-inky.css',
        array(),
        REGGIE_INKY_VERSION
    );
}
add_action('wp_enqueue_scripts', 'reggie_inky_register_assets');

/**
 * The story files the plugin can play: every .json file in the plugin
 * folder. Returns plain filenames, sorted.
 */
function reggie_inky_list_stories() {
    $files = glob(REGGIE_INKY_DIR . '*.json');
    if (!$files) {
        return array();
    }
    $stories = array();
    foreach ($files as $file) {
        $stories[] = basename($file);
    }
    sort($stories);
    return $stories;
}

/**
 * The image placeholders a compiled story uses, with usage counts.
 *
 * In the compiled Ink JSON, image tags are strings like
 * "^IMAGE: images/clawsworth_fountain.jpg". This reads the story file and
 * returns an array of placeholder filename => number of times used, in
 * the order the placeholders first appear in the story.
 */
function reggie_inky_story_images($story_file) {
    $path = REGGIE_INKY_DIR . basename((string) $story_file);
    if (!file_exists($path)) {
        return array();
    }
    $json = file_get_contents($path);
    if ($json === false || $json === '') {
        return array();
    }
    if (!preg_match_all('/\^IMAGE:\s*([^"]+)/', $json, $matches)) {
        return array();
    }
    $counts = array();
    foreach ($matches[1] as $raw) {
        $name = basename(trim($raw));
        if ($name === '') {
            continue;
        }
        $counts[$name] = isset($counts[$name]) ? $counts[$name] + 1 : 1;
    }
    return $counts;
}

/**
 * The saved image assignments: story file => placeholder filename =>
 * Media Library attachment ID. Stored in one WordPress option.
 */
function reggie_inky_get_image_assignments() {
    $all = get_option(REGGIE_INKY_IMAGE_OPTION, array());
    return is_array($all) ? $all : array();
}

/**
 * A short fingerprint of one story's stored assignments. The admin form
 * carries the fingerprint of the assignments as they were when the form
 * was rendered, and the save handler checks it before saving. If the
 * stored assignments have changed in the meantime (the same story page
 * open in another tab, a form left open, a page restored by the back
 * button), the fingerprints differ and the save is refused, so a stale
 * form cannot silently overwrite newer assignments with its older
 * state.
 */
function reggie_inky_assignments_stamp($story_map) {
    if (!is_array($story_map)) {
        $story_map = array();
    }
    return md5((string) wp_json_encode($story_map));
}

/**
 * The player image map for one story: placeholder filename => URL of the
 * assigned Media Library image (large size). Placeholders with no valid
 * assignment are left out, so the player falls back to the plugin
 * images/ folder for them.
 */
function reggie_inky_player_image_map($story_file) {
    $all = reggie_inky_get_image_assignments();
    $story_file = basename((string) $story_file);
    if (empty($all[$story_file]) || !is_array($all[$story_file])) {
        return array();
    }
    $map = array();
    foreach ($all[$story_file] as $filename => $attachment_id) {
        $attachment_id = (int) $attachment_id;
        if ($attachment_id <= 0) {
            continue;
        }
        $url = wp_get_attachment_image_url($attachment_id, 'large');
        if ($url) {
            $map[$filename] = $url;
        }
    }
    return $map;
}

/**
 * Shortcode: [reggie_inky]
 *
 * Optional attributes:
 *   story="filename.json"  Use a different story file from the plugin folder.
 *                          Defaults to story.json. Each story file gets its
 *                          own save slot in the player's browser, so several
 *                          adventures can run on one site without their
 *                          saved games overwriting each other.
 *   next_url="https://..." The page of the next adventure. When the story
 *                          ends, the player is shown a link to it. Leave it
 *                          off and nothing extra is shown at the end.
 *   next_title="..."       Text for that link. Defaults to
 *                          "Continue to the next adventure".
 *   panel="600"            Optional. A height in pixels (a plain positive
 *                          integer). The story area is constrained to
 *                          that height and scrolls inside the player
 *                          itself, with the toolbar held above the
 *                          scrolling area. Leave it off and the story
 *                          grows in the normal page flow.
 *   mode="stage"           Optional. Stage presentation: only the
 *                          current passage is shown, and following a
 *                          choice fades the old passage out and the new
 *                          one in, instead of the whole transcript
 *                          growing down the page. The new passage's
 *                          text then types in, typewriter style, at a
 *                          speed the reader picks in the toolbar
 *                          (Instant, Steady or Brisk; the choice is
 *                          remembered across stories). The saved game is
 *                          the same in every presentation, so a player
 *                          can resume in a different mode from the one
 *                          they started in. Any other value, or no mode
 *                          at all, gives the default flow presentation.
 *                          If a valid panel attribute is present as
 *                          well, panel mode wins and mode is ignored.
 *
 * A story update is simply replacing story.json in the plugin folder with a
 * newly compiled one. No code changes are needed. Pointing an adventure
 * onward to a sequel is just adding next_url (and next_title) to its
 * shortcode once the sequel page exists.
 *
 * Story images resolve in this order: an image assigned to the story in
 * the Reggie Inky admin page (Media Library), then the file of the same
 * name in the plugin images/ folder. Missing images are skipped.
 */
function reggie_inky_shortcode($atts) {
    $atts = shortcode_atts(
        array(
            'story'      => 'story.json',
            'next_url'   => '',
            'next_title' => '',
            'panel'      => '',
            'mode'       => '',
        ),
        $atts,
        'reggie_inky'
    );

    // Only allow a plain filename inside the plugin folder.
    $story_file = basename((string) $atts['story']);
    if (!file_exists(REGGIE_INKY_DIR . $story_file)) {
        return '<p class="reggie-inky-error">' .
            esc_html__('The adventure story file could not be found. Please tell the site owner.', 'reggie-inky') .
            '</p>';
    }

    $next_url = esc_url((string) $atts['next_url']);
    $next_title = sanitize_text_field((string) $atts['next_title']);
    if ($next_url !== '' && $next_title === '') {
        $next_title = __('Continue to the next adventure', 'reggie-inky');
    }

    // Panel mode: only a plain positive integer number of pixels counts.
    // Anything else ("600px", "50%", "-10", "0", text) is ignored and the
    // player behaves exactly as it does without the attribute.
    $panel_raw = trim((string) $atts['panel']);
    $panel_height = 0;
    if ($panel_raw !== '' && preg_match('/^\d+$/', $panel_raw)) {
        $panel_height = (int) $panel_raw;
    }

    // Stage mode: only the exact value "stage" (any case) counts, and
    // a valid panel attribute wins over it, because a fixed height
    // scrolling panel and a one passage stage are opposite answers to
    // the same layout question and the panel is the more explicit one.
    $stage_mode = strtolower(trim((string) $atts['mode'])) === 'stage'
        && $panel_height === 0;

    wp_enqueue_script('reggie-inky-runtime');
    wp_enqueue_script('reggie-inky-player');
    wp_enqueue_style('reggie-inky-style');

    // The save slot is per story file (plus the story version), so two
    // adventures on the same site never overwrite each other's saves.
    $save_slug = sanitize_key(pathinfo($story_file, PATHINFO_FILENAME));

    $config = array(
        'storyUrl'     => REGGIE_INKY_URL . $story_file,
        'imagesUrl'    => REGGIE_INKY_URL . 'images/',
        'imageMap'     => (object) reggie_inky_player_image_map($story_file),
        'storyVersion' => REGGIE_INKY_STORY_VERSION,
        'saveKey'      => 'reggie-inky-save-' . $save_slug . '-v' . REGGIE_INKY_STORY_VERSION,
        'nextUrl'      => $next_url,
        'nextTitle'    => $next_title,
    );

    // A unique id per instance, so the shortcode can be used more than once.
    static $instance = 0;
    $instance++;
    $id = 'reggie-inky-' . $instance;

    ob_start();
    ?>
    <div class="reggie-inky<?php echo $panel_height > 0 ? ' reggie-inky-panel' : ''; ?><?php echo $stage_mode ? ' reggie-inky-mode-stage' : ''; ?>" id="<?php echo esc_attr($id); ?>"
         <?php if ($panel_height > 0) : ?>style="--reggie-inky-panel-height:<?php echo $panel_height; ?>px"<?php endif; ?>
         <?php if ($stage_mode) : ?>data-mode="stage"<?php endif; ?>
         data-reggie-inky-config="<?php echo esc_attr(wp_json_encode($config)); ?>">
        <div class="reggie-inky-toolbar">
            <button type="button" class="reggie-inky-restart" hidden>
                <?php esc_html_e('Restart the adventure', 'reggie-inky'); ?>
            </button>
            <?php if ($stage_mode) : ?>
            <label class="reggie-inky-speed"><?php esc_html_e('Text speed', 'reggie-inky'); ?>
                <select class="reggie-inky-speed-select">
                    <option value="instant"><?php esc_html_e('Instant', 'reggie-inky'); ?></option>
                    <option value="steady" selected><?php esc_html_e('Steady', 'reggie-inky'); ?></option>
                    <option value="brisk"><?php esc_html_e('Brisk', 'reggie-inky'); ?></option>
                </select>
            </label>
            <?php endif; ?>
            <span class="reggie-inky-status" role="status"></span>
        </div>
        <?php if ($panel_height > 0) : ?>
        <div class="reggie-inky-scroll">
        <?php endif; ?>
        <div class="reggie-inky-story" aria-live="polite">
            <p class="reggie-inky-loading"><?php esc_html_e('Loading the adventure...', 'reggie-inky'); ?></p>
        </div>
        <div class="reggie-inky-choices"></div>
        <?php if ($panel_height > 0) : ?>
        </div>
        <?php endif; ?>
        <noscript>
            <p><?php esc_html_e('This interactive adventure needs JavaScript switched on in your browser.', 'reggie-inky'); ?></p>
        </noscript>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode('reggie_inky', 'reggie_inky_shortcode');

/**
 * Admin menu page: Reggie Inky. Lists the stories in the plugin folder
 * and, for a chosen story, lets an admin assign a Media Library image to
 * each image placeholder the story uses.
 */
function reggie_inky_admin_menu() {
    add_menu_page(
        __('Reggie Inky', 'reggie-inky'),
        __('Reggie Inky', 'reggie-inky'),
        'manage_options',
        'reggie-inky',
        'reggie_inky_admin_page',
        'dashicons-book-alt'
    );
}
add_action('admin_menu', 'reggie_inky_admin_menu');

/**
 * The Media Library picker is only needed on the plugin admin page.
 */
function reggie_inky_admin_assets($hook) {
    if ($hook !== 'toplevel_page_reggie-inky') {
        return;
    }
    wp_enqueue_media();
    wp_enqueue_script(
        'reggie-inky-admin',
        REGGIE_INKY_URL . 'js/reggie-inky-admin.js',
        array('jquery'),
        REGGIE_INKY_VERSION,
        true
    );
}
add_action('admin_enqueue_scripts', 'reggie_inky_admin_assets');

/**
 * Save the image assignments posted from the admin page.
 * Rows arrive as parallel arrays: ri_name[i] is the placeholder filename,
 * ri_id[i] is the chosen attachment ID (0 or empty means no assignment).
 * Only placeholders the story actually uses are accepted.
 * Returns true when a save happened.
 */
function reggie_inky_handle_image_save() {
    if (!isset($_POST['reggie_inky_save_images'])) {
        return false;
    }
    if (!current_user_can('manage_options')) {
        return false;
    }
    if (!check_admin_referer('reggie_inky_images')) {
        return false;
    }
    $story = isset($_POST['reggie_inky_story'])
        ? basename(sanitize_text_field(wp_unslash($_POST['reggie_inky_story'])))
        : '';
    if ($story === '' || !in_array($story, reggie_inky_list_stories(), true)) {
        return false;
    }

    // Stale form guard. The whole of this story's map is rebuilt from
    // the submitted rows below, so the form must reflect the stored
    // assignments as they are now, not as they were when some older
    // copy of the form was rendered. A form that carries no stamp, or
    // a stamp that no longer matches, is refused without touching the
    // option.
    $all = reggie_inky_get_image_assignments();
    $current_map = isset($all[$story]) && is_array($all[$story]) ? $all[$story] : array();
    $submitted_stamp = isset($_POST['reggie_inky_stamp'])
        ? sanitize_text_field(wp_unslash($_POST['reggie_inky_stamp']))
        : '';
    if (!hash_equals(reggie_inky_assignments_stamp($current_map), $submitted_stamp)) {
        $GLOBALS['reggie_inky_save_notice'] = 'stale';
        return false;
    }

    $placeholders = reggie_inky_story_images($story);
    $names = isset($_POST['ri_name']) && is_array($_POST['ri_name']) ? wp_unslash($_POST['ri_name']) : array();
    $ids = isset($_POST['ri_id']) && is_array($_POST['ri_id']) ? wp_unslash($_POST['ri_id']) : array();

    $map = array();
    foreach ($names as $i => $name) {
        $name = basename(sanitize_text_field((string) $name));
        if (!isset($placeholders[$name])) {
            continue;
        }
        $attachment_id = isset($ids[$i]) ? (int) $ids[$i] : 0;
        if ($attachment_id > 0) {
            $map[$name] = $attachment_id;
        }
    }

    if ($map) {
        $all[$story] = $map;
    } else {
        unset($all[$story]);
    }
    update_option(REGGIE_INKY_IMAGE_OPTION, $all);
    return true;
}

/**
 * The Reggie Inky admin page. Plain WordPress admin styling throughout.
 */
function reggie_inky_admin_page() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You do not have permission to manage Reggie Inky stories.', 'reggie-inky'));
    }

    $saved = reggie_inky_handle_image_save();
    $stories = reggie_inky_list_stories();
    $assignments = reggie_inky_get_image_assignments();

    $story = isset($_GET['story'])
        ? basename(sanitize_text_field(wp_unslash($_GET['story'])))
        : '';
    if ($story !== '' && !in_array($story, $stories, true)) {
        $story = '';
    }

    echo '<div class="wrap">';
    echo '<h1>' . esc_html__('Reggie Inky', 'reggie-inky') . '</h1>';

    if ($saved) {
        echo '<div class="notice notice-success"><p>' .
            esc_html__('Image assignments saved.', 'reggie-inky') .
            '</p></div>';
    } elseif (!empty($GLOBALS['reggie_inky_save_notice']) && $GLOBALS['reggie_inky_save_notice'] === 'stale') {
        echo '<div class="notice notice-warning"><p>' .
            esc_html__('These image assignments were not saved, because the assignments changed while this page was open, for example in another tab. Reload the page to see the current assignments, then make your changes again.', 'reggie-inky') .
            '</p></div>';
    }

    if ($story === '') {
        // Story list.
        echo '<p>' . esc_html__('Choose a story to manage its images. An assigned image replaces the file of the same name in the plugin images folder. Stories with no assignments use the plugin images folder as before.', 'reggie-inky') . '</p>';
        if (!$stories) {
            echo '<p>' . esc_html__('No story files were found in the plugin folder.', 'reggie-inky') . '</p>';
        } else {
            echo '<table class="widefat striped"><thead><tr>';
            echo '<th>' . esc_html__('Story file', 'reggie-inky') . '</th>';
            echo '<th>' . esc_html__('Image placeholders', 'reggie-inky') . '</th>';
            echo '<th>' . esc_html__('Images assigned', 'reggie-inky') . '</th>';
            echo '<th></th>';
            echo '</tr></thead><tbody>';
            foreach ($stories as $file) {
                $placeholders = reggie_inky_story_images($file);
                $assigned = isset($assignments[$file]) && is_array($assignments[$file])
                    ? count($assignments[$file])
                    : 0;
                $url = admin_url('admin.php?page=reggie-inky&story=' . urlencode($file));
                echo '<tr>';
                echo '<td><strong>' . esc_html($file) . '</strong></td>';
                echo '<td>' . esc_html((string) count($placeholders)) . '</td>';
                echo '<td>' . esc_html((string) $assigned) . '</td>';
                echo '<td><a class="button" href="' . esc_url($url) . '">' .
                    esc_html__('Manage images', 'reggie-inky') . '</a></td>';
                echo '</tr>';
            }
            echo '</tbody></table>';
        }
        echo '</div>';
        return;
    }

    // One story: its image placeholders.
    $placeholders = reggie_inky_story_images($story);
    $story_map = isset($assignments[$story]) && is_array($assignments[$story])
        ? $assignments[$story]
        : array();
    $list_url = admin_url('admin.php?page=reggie-inky');

    echo '<p><a href="' . esc_url($list_url) . '">' .
        esc_html__('Back to the story list', 'reggie-inky') . '</a></p>';
    echo '<h2>' . esc_html(sprintf(__('Images for %s', 'reggie-inky'), $story)) . '</h2>';
    echo '<p>' . esc_html__('For each image the story uses, you can upload a new image or choose one from the Media Library. The assigned image is shown to players instead of the file of the same name in the plugin images folder. Remove an assignment to go back to the plugin folder file.', 'reggie-inky') . '</p>';

    if (!$placeholders) {
        echo '<p>' . esc_html__('This story does not use any images.', 'reggie-inky') . '</p>';
        echo '</div>';
        return;
    }

    echo '<style>.reggie-inky-thumb img{max-width:80px;height:auto;}</style>';
    echo '<form method="post" action="' . esc_url(admin_url('admin.php?page=reggie-inky&story=' . urlencode($story))) . '">';
    wp_nonce_field('reggie_inky_images');
    echo '<input type="hidden" name="reggie_inky_story" value="' . esc_attr($story) . '" />';
    echo '<input type="hidden" name="reggie_inky_stamp" value="' . esc_attr(reggie_inky_assignments_stamp($story_map)) . '" />';
    echo '<table class="widefat striped"><thead><tr>';
    echo '<th>' . esc_html__('Image placeholder', 'reggie-inky') . '</th>';
    echo '<th>' . esc_html__('Current image', 'reggie-inky') . '</th>';
    echo '<th>' . esc_html__('Assign an image', 'reggie-inky') . '</th>';
    echo '</tr></thead><tbody>';

    $i = 0;
    foreach ($placeholders as $filename => $count) {
        $attachment_id = isset($story_map[$filename]) ? (int) $story_map[$filename] : 0;
        $folder_file = REGGIE_INKY_DIR . 'images/' . $filename;
        $folder_url = REGGIE_INKY_URL . 'images/' . $filename;

        echo '<tr>';
        echo '<td><strong>' . esc_html($filename) . '</strong><br />';
        echo esc_html(sprintf(
            _n('Used once in the story', 'Used %d times in the story', $count, 'reggie-inky'),
            $count
        ));
        echo '</td>';

        echo '<td><span class="reggie-inky-thumb">';
        if ($attachment_id > 0) {
            $thumb = wp_get_attachment_image($attachment_id, array(80, 80));
            echo $thumb ? $thumb : esc_html__('(image not found)', 'reggie-inky');
        } elseif (file_exists($folder_file)) {
            echo '<img src="' . esc_url($folder_url) . '" alt="" />';
        } else {
            echo esc_html__('No image yet', 'reggie-inky');
        }
        echo '</span><br /><span class="reggie-inky-source">';
        if ($attachment_id > 0) {
            echo esc_html(sprintf(__('Media Library, attachment %d', 'reggie-inky'), $attachment_id));
        } elseif (file_exists($folder_file)) {
            echo esc_html__('Plugin images folder', 'reggie-inky');
        }
        echo '</span></td>';

        echo '<td>';
        echo '<input type="hidden" name="ri_name[' . $i . ']" value="' . esc_attr($filename) . '" />';
        echo '<input type="hidden" class="reggie-inky-id" name="ri_id[' . $i . ']" value="' . esc_attr((string) $attachment_id) . '" />';
        echo '<button type="button" class="button reggie-inky-pick">' .
            esc_html__('Upload or choose an image', 'reggie-inky') . '</button> ';
        echo '<button type="button" class="button reggie-inky-clear">' .
            esc_html__('Remove assignment', 'reggie-inky') . '</button>';
        echo '</td>';
        echo '</tr>';
        $i++;
    }

    echo '</tbody></table>';
    echo '<p class="submit"><input type="submit" name="reggie_inky_save_images" class="button button-primary" value="' .
        esc_attr__('Save image assignments', 'reggie-inky') . '" /></p>';
    echo '</form>';
    echo '</div>';
}
