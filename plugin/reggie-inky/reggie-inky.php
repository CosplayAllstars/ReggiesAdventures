<?php
/**
 * Plugin Name:       Reggie Inky
 * Description:       Plays the "Reggie and the Thirteenth Hour" interactive adventure in a page, using the Ink story file shipped with the plugin. Place the [reggie_inky] shortcode on any page.
 * Version:           1.1.0
 * Author:            Simon Wells (K2Joom) and Reggie
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * Text Domain:       reggie-inky
 */

if (!defined('ABSPATH')) {
    exit;
}

define('REGGIE_INKY_VERSION', '1.1.0');
define('REGGIE_INKY_STORY_VERSION', '13');
define('REGGIE_INKY_DIR', plugin_dir_path(__FILE__));
define('REGGIE_INKY_URL', plugin_dir_url(__FILE__));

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
 *
 * A story update is simply replacing story.json in the plugin folder with a
 * newly compiled one. No code changes are needed. Pointing an adventure
 * onward to a sequel is just adding next_url (and next_title) to its
 * shortcode once the sequel page exists.
 */
function reggie_inky_shortcode($atts) {
    $atts = shortcode_atts(
        array(
            'story'      => 'story.json',
            'next_url'   => '',
            'next_title' => '',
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

    wp_enqueue_script('reggie-inky-runtime');
    wp_enqueue_script('reggie-inky-player');
    wp_enqueue_style('reggie-inky-style');

    // The save slot is per story file (plus the story version), so two
    // adventures on the same site never overwrite each other's saves.
    $save_slug = sanitize_key(pathinfo($story_file, PATHINFO_FILENAME));

    $config = array(
        'storyUrl'     => REGGIE_INKY_URL . $story_file,
        'imagesUrl'    => REGGIE_INKY_URL . 'images/',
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
    <div class="reggie-inky" id="<?php echo esc_attr($id); ?>"
         data-reggie-inky-config="<?php echo esc_attr(wp_json_encode($config)); ?>">
        <div class="reggie-inky-toolbar">
            <button type="button" class="reggie-inky-restart" hidden>
                <?php esc_html_e('Restart the adventure', 'reggie-inky'); ?>
            </button>
            <span class="reggie-inky-status" role="status"></span>
        </div>
        <div class="reggie-inky-story" aria-live="polite">
            <p class="reggie-inky-loading"><?php esc_html_e('Loading the adventure...', 'reggie-inky'); ?></p>
        </div>
        <div class="reggie-inky-choices"></div>
        <noscript>
            <p><?php esc_html_e('This interactive adventure needs JavaScript switched on in your browser.', 'reggie-inky'); ?></p>
        </noscript>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode('reggie_inky', 'reggie_inky_shortcode');
