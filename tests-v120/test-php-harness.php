<?php
// Test harness for Reggie Inky 1.2.0 with WordPress function stubs.
// Usage: php test-php-harness.php
// Not part of the plugin. Exercises the story image parser, the shortcode
// config with and without an image mapping, the save handler, and the
// admin page rendering.

error_reporting(E_ALL);
$failures = array();
function check($label, $cond) {
    global $failures;
    echo ($cond ? 'PASS' : 'FAIL') . ': ' . $label . "\n";
    if (!$cond) { $failures[] = $label; }
}

// ---------------------------------------------------------------- stubs
define('ABSPATH', '/tmp/wp/');

$GLOBALS['ri_options'] = array();
$GLOBALS['ri_enqueued_media'] = 0;
$GLOBALS['ri_menu_pages'] = array();

function plugin_dir_path($file) { return dirname($file) . '/'; }
function plugin_dir_url($file) { return 'https://example.test/wp-content/plugins/reggie-inky/'; }
function add_action($hook, $cb) { $GLOBALS['ri_actions'][$hook][] = $cb; }
function add_shortcode($tag, $cb) { $GLOBALS['ri_shortcodes'][$tag] = $cb; }
function add_menu_page($t, $m, $cap, $slug, $cb, $icon = '') {
    $GLOBALS['ri_menu_pages'][$slug] = $cb;
}
function wp_register_script() {}
function wp_register_style() {}
function wp_enqueue_script() {}
function wp_enqueue_style() {}
function wp_enqueue_media() { $GLOBALS['ri_enqueued_media']++; }
function shortcode_atts($defaults, $atts, $tag = '') {
    return array_merge($defaults, is_array($atts) ? $atts : array());
}
function __($s, $d = 'default') { return $s; }
function _n($one, $many, $n, $d = 'default') { return $n == 1 ? $one : $many; }
function esc_html__($s, $d = 'default') { return $s; }
function esc_html_e($s, $d = 'default') { echo $s; }
function esc_html($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function esc_attr($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function esc_attr__($s, $d = 'default') { return esc_attr($s); }
function esc_url($s) { return (string) $s; }
function sanitize_text_field($s) { return trim(strip_tags((string) $s)); }
function sanitize_key($s) { return preg_replace('/[^a-z0-9_\-]/', '', strtolower((string) $s)); }
function wp_unslash($v) {
    if (is_array($v)) { return array_map('wp_unslash', $v); }
    return stripslashes((string) $v);
}
function wp_json_encode($data) { return json_encode($data); }
function get_option($name, $default = false) {
    return array_key_exists($name, $GLOBALS['ri_options']) ? $GLOBALS['ri_options'][$name] : $default;
}
function update_option($name, $value) { $GLOBALS['ri_options'][$name] = $value; return true; }
function wp_get_attachment_image_url($id, $size = 'thumbnail') {
    $id = (int) $id;
    if ($id <= 0) { return false; }
    if ($id === 999) { return false; } // pretend this attachment was deleted
    return 'https://example.test/uploads/att-' . $id . '-' . $size . '.jpg';
}
function wp_get_attachment_image($id, $size = 'thumbnail') {
    return '<img src="https://example.test/uploads/att-' . (int) $id . '-thumb.jpg" alt="" />';
}
function current_user_can($cap) { return true; }
function wp_create_nonce($action) { return 'testnonce'; }
function wp_verify_nonce($nonce, $action) { return $nonce === 'testnonce'; }
function check_admin_referer($action) {
    return isset($_REQUEST['_wpnonce']) && $_REQUEST['_wpnonce'] === 'testnonce';
}
function wp_nonce_field($action) {
    return '<input type="hidden" name="_wpnonce" value="testnonce" />';
}
function admin_url($path = '') { return 'https://example.test/wp-admin/' . $path; }
function wp_die($msg) { throw new Exception('wp_die: ' . $msg); }

// ---------------------------------------------------------------- load
require dirname(__DIR__) . '/plugin/reggie-inky/reggie-inky.php';

check('plugin version is 1.2.0', REGGIE_INKY_VERSION === '1.2.0');
// Fire the admin_menu action, as WordPress would, then check the page.
foreach ((array) ($GLOBALS['ri_actions']['admin_menu'] ?? array()) as $cb) { call_user_func($cb); }
check('admin menu page registered', isset($GLOBALS['ri_menu_pages']['reggie-inky']));

// ------------------------------------------------------- placeholder parse
$images = reggie_inky_story_images('story.json');
check('story.json has 45 unique image placeholders', count($images) === 45);
check('passage-divider.png counted 43 times', isset($images['passage-divider.png']) && $images['passage-divider.png'] === 43);
check('clawsworth_fountain.jpg present once', isset($images['clawsworth_fountain.jpg']) && $images['clawsworth_fountain.jpg'] === 1);
check('missing story file gives empty list', reggie_inky_story_images('no-such-story.json') === array());
check('story list finds story.json', in_array('story.json', reggie_inky_list_stories(), true));

// ------------------------------------------------- shortcode, no mapping
function ri_config_from($html) {
    if (!preg_match('/data-reggie-inky-config="([^"]*)"/', $html, $m)) { return null; }
    return json_decode(html_entity_decode($m[1], ENT_QUOTES, 'UTF-8'), true);
}

$GLOBALS['ri_options'] = array();
$cfg = ri_config_from(reggie_inky_shortcode(array()));
check('shortcode renders without mapping', $cfg !== null);
check('config imageMap empty without assignments', isset($cfg['imageMap']) && (array) $cfg['imageMap'] === array());
check('config saveKey unchanged', $cfg['saveKey'] === 'reggie-inky-save-story-v13');
check('config storyUrl points at story.json', substr($cfg['storyUrl'], -10) === 'story.json');
check('config imagesUrl is the plugin images folder', substr($cfg['imagesUrl'], -7) === 'images/');

// ---------------------------------------------------- shortcode, mapping
$GLOBALS['ri_options'] = array(
    'reggie_inky_image_map' => array(
        'story.json' => array(
            'clawsworth_fountain.jpg' => 101,
            'passage-divider.png'     => 102,
            'deleted_image.jpg'       => 999, // attachment gone: must drop out
            'zero.jpg'                => 0,   // invalid id: must drop out
        ),
        'other-story.json' => array(
            'clawsworth_fountain.jpg' => 555, // another story: must not leak in
        ),
    ),
);
$cfg = ri_config_from(reggie_inky_shortcode(array()));
check('imageMap has the mapped fountain URL (large size)',
    isset($cfg['imageMap']['clawsworth_fountain.jpg']) &&
    $cfg['imageMap']['clawsworth_fountain.jpg'] === 'https://example.test/uploads/att-101-large.jpg');
check('imageMap has the mapped divider URL',
    isset($cfg['imageMap']['passage-divider.png']) &&
    $cfg['imageMap']['passage-divider.png'] === 'https://example.test/uploads/att-102-large.jpg');
check('imageMap drops the deleted attachment', !isset($cfg['imageMap']['deleted_image.jpg']));
check('imageMap drops a zero attachment id', !isset($cfg['imageMap']['zero.jpg']));
check('imageMap does not leak other stories in', count((array) $cfg['imageMap']) === 2);

// next_url and next_title still work alongside the mapping
$cfg = ri_config_from(reggie_inky_shortcode(array(
    'next_url' => 'https://example.test/adventures/two/',
)));
check('next_url still passed through', $cfg['nextUrl'] === 'https://example.test/adventures/two/');
check('next_title default still filled in', $cfg['nextTitle'] === 'Continue to the next adventure');

// missing story file error path still works
$html = reggie_inky_shortcode(array('story' => 'no-such-story.json'));
check('missing story file shows the error message', strpos($html, 'reggie-inky-error') !== false);

// ------------------------------------------------------------- panel mode
$html = reggie_inky_shortcode(array());
check('no panel attribute: no panel class', strpos($html, 'reggie-inky-panel') === false);
check('no panel attribute: no scroll region', strpos($html, 'reggie-inky-scroll') === false);
check('no panel attribute: no panel height variable', strpos($html, '--reggie-inky-panel-height') === false);

$html = reggie_inky_shortcode(array('panel' => '600'));
check('panel=600 adds the panel modifier class', strpos($html, 'reggie-inky reggie-inky-panel') !== false);
check('panel=600 sets the height custom property', strpos($html, '--reggie-inky-panel-height:600px') !== false);
check('panel=600 wraps the story in a scroll region', strpos($html, 'class="reggie-inky-scroll"') !== false);
check('panel=600 keeps the toolbar outside the scroll region',
    strpos($html, 'reggie-inky-toolbar') < strpos($html, 'reggie-inky-scroll'));
check('panel=600 scroll region wraps story and choices',
    strpos($html, 'reggie-inky-scroll') < strpos($html, 'reggie-inky-story') &&
    strpos($html, 'reggie-inky-story') < strpos($html, 'reggie-inky-choices'));

foreach (array('600px', '50%', '-10', '0', 'abc', '60.5', '') as $bad) {
    $html = reggie_inky_shortcode(array('panel' => $bad));
    check('panel="' . $bad . '" is ignored', strpos($html, 'reggie-inky-panel') === false
        && strpos($html, 'reggie-inky-scroll') === false);
}

$html = reggie_inky_shortcode(array('panel' => ' 450 '));
check('panel with surrounding spaces is accepted after trim',
    strpos($html, '--reggie-inky-panel-height:450px') !== false);

// --------------------------------------------------------- save handler
$GLOBALS['ri_options'] = array();
$_GET = array('story' => 'story.json');
$_REQUEST = array('_wpnonce' => 'testnonce');
$_POST = array(
    'reggie_inky_save_images' => '1',
    'reggie_inky_story'       => 'story.json',
    '_wpnonce'                => 'testnonce',
    'ri_name' => array('clawsworth_fountain.jpg', 'passage-divider.png', 'not_a_placeholder.jpg'),
    'ri_id'   => array('101', '0', '777'),
);
check('save handler accepts a valid save', reggie_inky_handle_image_save() === true);
$saved = get_option('reggie_inky_image_map', array());
check('save stored the fountain assignment',
    isset($saved['story.json']['clawsworth_fountain.jpg']) && $saved['story.json']['clawsworth_fountain.jpg'] === 101);
check('save left the divider unassigned (id 0)', !isset($saved['story.json']['passage-divider.png']));
check('save ignored a name the story does not use', !isset($saved['story.json']['not_a_placeholder.jpg']));

// bad nonce: no save
$_REQUEST = array('_wpnonce' => 'wrong');
$_POST['_wpnonce'] = 'wrong';
$before = get_option('reggie_inky_image_map', array());
check('save handler refuses a bad nonce', reggie_inky_handle_image_save() === false);
check('option untouched after bad nonce', get_option('reggie_inky_image_map', array()) === $before);
$_POST = array(); $_REQUEST = array();

// ------------------------------------------------------ admin rendering
$GLOBALS['ri_options'] = array(
    'reggie_inky_image_map' => array('story.json' => array('clawsworth_fountain.jpg' => 101)),
);
$_GET = array();
ob_start(); reggie_inky_admin_page(); $list_html = ob_get_clean();
check('story list page names story.json', strpos($list_html, 'story.json') !== false);
check('story list page shows 45 placeholders', strpos($list_html, '>45<') !== false);
check('story list page shows 1 assigned', strpos($list_html, '>1<') !== false);

$_GET = array('story' => 'story.json');
ob_start(); reggie_inky_admin_page(); $story_html = ob_get_clean();
check('story page lists the divider placeholder', strpos($story_html, 'passage-divider.png') !== false);
check('story page notes the divider usage count', strpos($story_html, 'Used 43 times in the story') !== false);
check('story page shows the assigned attachment', strpos($story_html, 'Media Library, attachment 101') !== false);
check('story page shows plugin folder source for unassigned', strpos($story_html, 'Plugin images folder') !== false);
check('story page has picker buttons', substr_count($story_html, 'reggie-inky-pick') === 45);
check('story page has the save button', strpos($story_html, 'reggie_inky_save_images') !== false);

// admin assets only on our page, with media enqueued
$GLOBALS['ri_enqueued_media'] = 0;
reggie_inky_admin_assets('plugins.php');
check('media not enqueued on other admin pages', $GLOBALS['ri_enqueued_media'] === 0);
reggie_inky_admin_assets('toplevel_page_reggie-inky');
check('media enqueued on the Reggie Inky page', $GLOBALS['ri_enqueued_media'] === 1);

echo "\n" . ($failures ? count($failures) . " FAILURES\n" : "ALL PHP HARNESS CHECKS PASSED\n");
exit($failures ? 1 : 0);
