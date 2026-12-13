<?php
/**
 * Plugin Name:       caifu 丐版财富自由计算器
 * Plugin URI:        https://github.com/dich-pixel/caifudeguo-calculators
 * Description:       丐版财富自由（提前退休）计算器，中文界面、德语可选。短代码 [caifu_gaiban]。全部在浏览器中计算：不上传输入、不用 cookie、不写浏览器存储、不建数据表、不存选项。
 * Version:           0.1.3
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Author:            Rich Dr (caifudeguo.de)
 * License:           AGPL-3.0-only
 * License URI:       https://www.gnu.org/licenses/agpl-3.0.html
 * Text Domain:       caifu-gaiban
 *
 * Copyright (C) 2026 Rich Dr (caifudeguo.de).
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the
 * GNU Affero General Public License version 3 as published by the Free Software Foundation.
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even
 * the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See LICENSE.
 *
 * Corresponding source: see SOURCE.txt and the source/ folder of this plugin.
 */

if (!defined('ABSPATH')) {
    exit;
}

define('CAIFU_GAIBAN_VERSION', '0.1.3');

/**
 * Optional extra origins allowed to report the iframe height (filter caifu_gaiban_allowed_origins).
 * embed.js always requires event.source to be one of our iframes and event.origin to be that iframe's origin
 * (or one of these). The page origin is never accepted implicitly.
 *
 * @return string[]
 */
function caifu_gaiban_allowed_origins()
{
    $origins = array(
        'https://www.caifudeguo.de',
        'https://caifudeguo.de',
        caifu_gaiban_origin_of(home_url('/')),
        caifu_gaiban_origin_of(plugins_url('/', __FILE__)),
    );
    $origins = apply_filters('caifu_gaiban_allowed_origins', $origins);
    $clean = array();
    foreach ((array) $origins as $origin) {
        $origin = is_string($origin) ? caifu_gaiban_origin_of($origin) : '';
        if ($origin !== '' && !in_array($origin, $clean, true)) {
            $clean[] = $origin;
        }
    }
    return $clean;
}

/**
 * @param string $url
 * @return string
 */
function caifu_gaiban_origin_of($url)
{
    $parts = wp_parse_url(trim($url));
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return '';
    }
    $scheme = strtolower($parts['scheme']);
    if ($scheme !== 'https' && $scheme !== 'http') {
        return '';
    }
    $host = strtolower($parts['host']);
    if (!preg_match('/^[a-z0-9.-]+$/', $host)) {
        return '';
    }
    $port = isset($parts['port']) ? ':' . (int) $parts['port'] : '';
    return $scheme . '://' . $host . $port;
}

/**
 * Short content hash for cache busting.
 *
 * @param string $path
 * @return string
 */
function caifu_gaiban_file_ver($path)
{
    if (!is_file($path)) {
        return CAIFU_GAIBAN_VERSION;
    }
    $hash = hash_file('sha256', $path);
    return is_string($hash) && $hash !== '' ? substr($hash, 0, 12) : CAIFU_GAIBAN_VERSION;
}

/**
 * Cache-busting token for the iframe URL: <plugin version>-<content hash of index.html + app.js + index.css>.
 * Written at build time into app/asset-version.txt (scripts/asset-version.mjs); the same token is on the
 * inner asset URLs inside index.html. Falls back to hashing those files only if the file is missing.
 *
 * @return string
 */
function caifu_gaiban_asset_version()
{
    $file = __DIR__ . '/app/asset-version.txt';
    if (is_file($file)) {
        $v = trim((string) file_get_contents($file));
        if (preg_match('/^[0-9A-Za-z._-]{1,64}$/', $v)) {
            return $v;
        }
    }
    $hash = hash_init('sha256');
    hash_update($hash, CAIFU_GAIBAN_VERSION);
    foreach (array('app/index.html', 'app/assets/app.js', 'app/assets/index.css') as $rel) {
        $path = __DIR__ . '/' . $rel;
        hash_update($hash, "\0");
        if (is_file($path)) {
            $content = (string) file_get_contents($path);
            if ($rel === 'app/index.html') {
                $content = (string) preg_replace('/((?:src|href)="\.?\/?assets\/(?:app\.js|index\.css))\?v=[^"]*"/', '$1"', $content);
            }
            hash_update($hash, $content);
        }
    }
    hash_update($hash, "\0");
    return CAIFU_GAIBAN_VERSION . '-' . substr(hash_final($hash), 0, 12);
}

function caifu_gaiban_register_assets()
{
    wp_register_script(
        'caifu-gaiban-embed',
        plugins_url('assets/embed.js', __FILE__),
        array(),
        caifu_gaiban_file_ver(__DIR__ . '/assets/embed.js'),
        true
    );
}
add_action('wp_enqueue_scripts', 'caifu_gaiban_register_assets');

/**
 * Keep embed.js out of WP Rocket "Delay JavaScript execution" / defer, so the iframe height is correct
 * even before the first user interaction.
 *
 * @param mixed $list
 * @return array
 */
function caifu_gaiban_rocket_exclusions($list)
{
    if (!is_array($list)) {
        $list = array();
    }
    foreach (array('caifu-gaiban', 'caifuGaiban') as $item) {
        if (!in_array($item, $list, true)) {
            $list[] = $item;
        }
    }
    return $list;
}
add_filter('rocket_delay_js_exclusions', 'caifu_gaiban_rocket_exclusions');
add_filter('rocket_exclude_defer_js', 'caifu_gaiban_rocket_exclusions');

/**
 * @param string $tag
 * @param string $handle
 * @return string
 */
function caifu_gaiban_script_loader_tag($tag, $handle)
{
    if ($handle !== 'caifu-gaiban-embed' || !is_string($tag)) {
        return $tag;
    }
    $next = preg_replace('/<script\b(?![^>]*nowprocket)([^>]*\bsrc\s*=)/i', '<script nowprocket data-no-defer="true" data-no-optimize="true"$1', $tag);
    return is_string($next) ? $next : $tag;
}
add_filter('script_loader_tag', 'caifu_gaiban_script_loader_tag', 10, 2);

/**
 * [caifu_gaiban lang="zh|de" height="3600" title="..."]
 *
 * @param array|string $atts
 * @return string
 */
function caifu_gaiban_shortcode($atts)
{
    $atts = shortcode_atts(
        array(
            'height' => '3600',
            'title'  => '丐版财富自由计算器',
            'lang'   => '',
        ),
        is_array($atts) ? $atts : array(),
        'caifu_gaiban'
    );
    $height = max(300, min(20000, absint($atts['height'])));
    if (!wp_script_is('caifu-gaiban-embed', 'registered')) {
        caifu_gaiban_register_assets();
    }
    static $configured = false;
    if (!$configured) {
        $configured = true;
        wp_add_inline_script(
            'caifu-gaiban-embed',
            'window.caifuGaiban = ' . wp_json_encode(array('origins' => caifu_gaiban_allowed_origins())) . ';',
            'before'
        );
    }
    wp_enqueue_script('caifu-gaiban-embed');

    $src = add_query_arg('v', caifu_gaiban_asset_version(), plugins_url('app/index.html', __FILE__));
    $lang = is_string($atts['lang']) ? strtolower($atts['lang']) : '';
    if ($lang === 'de' || $lang === 'zh') {
        $src = add_query_arg('lang', $lang, $src);
    }
    $title = $atts['title'];
    if ($lang === 'de' && $title === '丐版财富自由计算器') {
        $title = 'Rechner: finanzielle Freiheit in der Sparversion';
    }
    return sprintf(
        '<iframe class="caifu-gaiban" src="%1$s" title="%2$s" style="width:100%%;height:%3$dpx;border:0;display:block;overflow:hidden" scrolling="no" loading="lazy" referrerpolicy="no-referrer"></iframe>',
        esc_url($src),
        esc_attr($title),
        $height
    );
}
add_shortcode('caifu_gaiban', 'caifu_gaiban_shortcode');
