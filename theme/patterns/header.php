<?php
/**
 * Title: Header
 * Slug: aoc/header
 * Categories: header
 * Block Types: core/template-part/header
 * Inserter: no
 *
 * SDU's brand guide asks units and projects to always appear with the SDU
 * logo, ideally in the opposite corner from their own name: project name top
 * left, SDU logo top right.
 */
?>
<!-- wp:group {"tagName":"div","className":"aoc-header","align":"full","style":{"spacing":{"padding":{"top":"1.5rem","bottom":"1.5rem"}}},"layout":{"type":"constrained","contentSize":"76rem"}} -->
<div class="wp-block-group alignfull aoc-header" style="padding-top:1.5rem;padding-bottom:1.5rem">
  <!-- wp:group {"className":"aoc-header__row","layout":{"type":"flex","flexWrap":"nowrap","justifyContent":"space-between"}} -->
  <div class="wp-block-group aoc-header__row">
    <!-- wp:site-title {"level":0,"className":"aoc-header__title","style":{"typography":{"fontSize":"1.35rem","lineHeight":"1.1"}}} /-->

    <!-- wp:group {"className":"aoc-header__end","layout":{"type":"flex","flexWrap":"nowrap","justifyContent":"right"}} -->
    <div class="wp-block-group aoc-header__end">
      <!-- wp:navigation {"overlayMenu":"mobile","className":"aoc-nav","layout":{"type":"flex","justifyContent":"right","flexWrap":"wrap"}} /-->

      <!-- wp:image {"width":"100px","sizeSlug":"full","linkDestination":"custom","className":"aoc-sdu-logo"} -->
      <figure class="wp-block-image size-full is-resized aoc-sdu-logo"><a href="https://www.sdu.dk"><img src="<?php echo esc_url(get_theme_file_uri('assets/img/sdu-logo.png')); ?>" alt="University of Southern Denmark (SDU)" style="width:100px"/></a></figure>
      <!-- /wp:image -->
    </div>
    <!-- /wp:group -->
  </div>
  <!-- /wp:group -->
</div>
<!-- /wp:group -->
