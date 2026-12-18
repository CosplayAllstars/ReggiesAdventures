<?php
// Test harness for Reggie Inky 1.3.0 with WordPress function stubs.
// Usage: php test-php-stage.php
// Not part of the plugin. Checks the version bump and the shortcode
// mode attribute: stage mode markup, panel winning over stage, and
// invalid mode values being ignored. The 1.2.x behaviour (image map,
// panel parsing, save handler, admin pages) is covered by the
// tests-v120 harness.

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

check('plugin version is 1.3.0', REGGIE_INKY_VERSION === '1.3.0');
check('story version unchanged at 13', REGGIE_INKY_STORY_VERSION === '13');

// ------------------------------------------------------- default (flow)
$html = reggie_inky_shortcode(array());
check('no mode: no data-mode attribute', strpos($html, 'data-mode') === false);
check('no mode: no stage class', strpos($html, 'reggie-inky-mode-stage') === false);
check('no mode: no panel class', strpos($html, 'reggie-inky-panel') === false);
check('no mode: no text speed control', strpos($html, 'reggie-inky-speed-select') === false);

// ------------------------------------------------------------- stage mode
$html = reggie_inky_shortcode(array('mode' => 'stage'));
check('mode=stage: data-mode="stage" is set', strpos($html, 'data-mode="stage"') !== false);
check('mode=stage: stage class is set', strpos($html, 'reggie-inky reggie-inky-mode-stage') !== false);
check('mode=stage: no scroll region', strpos($html, 'reggie-inky-scroll') === false);
check('mode=stage: no panel class', strpos($html, 'reggie-inky-panel') === false);
check('mode=stage: story and choices still rendered',
    strpos($html, 'reggie-inky-story') !== false && strpos($html, 'reggie-inky-choices') !== false);
check('mode=stage: toolbar still outside the story',
    strpos($html, 'reggie-inky-toolbar') < strpos($html, 'reggie-inky-story'));
check('mode=stage: text speed control is rendered',
    strpos($html, 'reggie-inky-speed-select') !== false);
check('mode=stage: speed control offers Instant, Steady and Brisk',
    strpos($html, '<option value="instant">Instant</option>') !== false
    && strpos($html, '<option value="steady" selected>Steady</option>') !== false
    && strpos($html, '<option value="brisk">Brisk</option>') !== false);
check('mode=stage: speed control sits in the toolbar',
    strpos($html, 'reggie-inky-toolbar') < strpos($html, 'reggie-inky-speed-select')
    && strpos($html, 'reggie-inky-speed-select') < strpos($html, 'reggie-inky-story'));

$html = reggie_inky_shortcode(array('mode' => 'Stage'));
check('mode=Stage: case does not matter', strpos($html, 'data-mode="stage"') !== false);

$html = reggie_inky_shortcode(array('mode' => ' stage '));
check('mode with surrounding spaces is accepted after trim',
    strpos($html, 'data-mode="stage"') !== false);

foreach (array('banana', 'flow', 'panel', '1', '') as $bad) {
    $html = reggie_inky_shortcode(array('mode' => $bad));
    check('mode="' . $bad . '" is ignored', strpos($html, 'data-mode') === false
        && strpos($html, 'reggie-inky-mode-stage') === false);
}

// ------------------------------------------------- panel wins over stage
$html = reggie_inky_shortcode(array('mode' => 'stage', 'panel' => '600'));
check('stage+panel=600: panel class wins', strpos($html, 'reggie-inky reggie-inky-panel') !== false);
check('stage+panel=600: scroll region present', strpos($html, 'class="reggie-inky-scroll"') !== false);
check('stage+panel=600: no data-mode attribute', strpos($html, 'data-mode') === false);
check('stage+panel=600: no stage class', strpos($html, 'reggie-inky-mode-stage') === false);
check('stage+panel=600: panel height still set',
    strpos($html, '--reggie-inky-panel-height:600px') !== false);
check('stage+panel=600: no text speed control (panel wins)',
    strpos($html, 'reggie-inky-speed-select') === false);

// An invalid panel does not block stage mode: panel only wins when it
// is itself valid.
$html = reggie_inky_shortcode(array('mode' => 'stage', 'panel' => 'abc'));
check('stage+panel=abc: invalid panel ignored, stage applies',
    strpos($html, 'data-mode="stage"') !== false
    && strpos($html, 'reggie-inky-scroll') === false);

echo "\n" . ($failures ? count($failures) . " FAILURES\n" : "ALL PHP STAGE CHECKS PASSED\n");
exit($failures ? 1 : 0);
