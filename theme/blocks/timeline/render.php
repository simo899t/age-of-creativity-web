<?php
/**
 * Server render of the Creators timeline.
 *
 * Prints the intro, the field filter, the view tabs and a plain list of every
 * creator. view.js draws the people as dots on a canvas (a turning cloud, the
 * fields over time, age at best-known work); without JavaScript (or for search
 * engines and screen readers) the list is still a complete, readable index.
 *
 * @var array    $attributes
 * @var string   $content
 * @var WP_Block $block
 */

if (!defined('ABSPATH')) {
    exit;
}

$data   = aoc_timeline_data();
$fields = [];
foreach ($data['fields'] as $f) {
    $fields[$f['slug']] = $f;
}

$title    = get_bloginfo('name');
$question = get_bloginfo('description');
// Set the small connecting words of the title in italics ("Age *of* Creativity").
$title_html = preg_replace(
    '/(?<=\s)(of|and|the|in|on|for|&amp;)(?=\s)/i',
    '<em>$1</em>',
    esc_html($title)
);

$wrapper = get_block_wrapper_attributes([
    'class'                => 'aoc-tl',
    'data-aoc-timeline'    => '',
    'aria-label'           => __('Timeline of creators', 'aoc'),
]);
?>
<section <?php echo $wrapper; // phpcs:ignore WordPress.Security.EscapeOutput ?>>
  <?php if (!empty($attributes['showTitle'])) : ?>
    <header class="aoc-tl-intro">
      <?php if (!empty($attributes['kicker'])) : ?>
        <p class="aoc-tl-kicker"><?php echo esc_html($attributes['kicker']); ?></p>
      <?php endif; ?>
      <h1 class="aoc-tl-title"><?php echo $title_html; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above ?></h1>
      <?php if ($question) : ?>
        <p class="aoc-tl-question"><?php echo esc_html($question); ?></p>
      <?php endif; ?>
    </header>
  <?php endif; ?>

  <div class="aoc-tl-fields" role="group" aria-label="<?php esc_attr_e('Show field', 'aoc'); ?>">
    <button type="button" class="aoc-tl-field" data-field="" aria-pressed="true"><?php esc_html_e('All fields', 'aoc'); ?></button>
    <?php foreach ($data['fields'] as $f) : ?>
      <button type="button" class="aoc-tl-field" data-field="<?php echo esc_attr($f['slug']); ?>" aria-pressed="false" style="--aoc-field:<?php echo esc_attr($f['color']); ?>">
        <span class="aoc-tl-swatch" aria-hidden="true"></span><?php echo esc_html($f['name']); ?>
      </button>
    <?php endforeach; ?>
  </div>

  <div class="aoc-tl-stage">
    <canvas class="aoc-tl-canvas" aria-hidden="true"></canvas>
    <div class="aoc-tl-card" aria-live="polite" hidden>
      <p class="aoc-tl-card-name"></p>
      <p class="aoc-tl-card-meta"></p>
      <p class="aoc-tl-card-desc"></p>
    </div>
    <ol class="aoc-tl-fallback">
      <?php foreach ($data['people'] as $p) : ?>
        <li>
          <strong><?php echo esc_html($p['name']); ?></strong>
          (<?php echo esc_html($p['born'] . '–' . ($p['died'] ?? '')); ?>)<?php
          if (isset($fields[$p['field']])) {
              echo ', ' . esc_html($fields[$p['field']]['name']);
          } ?>.
          <?php echo esc_html($p['description']); ?>
        </li>
      <?php endforeach; ?>
    </ol>
  </div>

  <p class="aoc-tl-caption"></p>
  <div class="aoc-tl-views" role="tablist" aria-label="<?php esc_attr_e('View', 'aoc'); ?>">
    <button type="button" role="tab" data-view="cloud" aria-selected="true"><?php esc_html_e('Cloud', 'aoc'); ?></button>
    <button type="button" role="tab" data-view="fields" aria-selected="false"><?php esc_html_e('Fields', 'aoc'); ?></button>
    <button type="button" role="tab" data-view="age" aria-selected="false"><?php esc_html_e('Age at best-known work', 'aoc'); ?></button>
  </div>

  <script type="application/json" class="aoc-tl-i18n"><?php echo wp_json_encode([
      'cloud'  => __('People, grouped by field. Bigger dots lived longer. Drag to turn, click a dot to read more.', 'aoc'),
      'fields' => __('Each field from %1$d (left) to %2$d (right). Dots sit at the year the person was born.', 'aoc'),
      'age'    => __('How old each person was when they made their best-known work.', 'aoc'),
      'known'  => __('best-known work %1$s (%2$d), aged %3$d', 'aoc'),
      'typical'=> __('typical age %d', 'aoc'),
      'years'  => __('%d yrs', 'aoc'),
  ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE); ?></script>
  <script type="application/json" class="aoc-tl-data"><?php echo wp_json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE); ?></script>
</section>
