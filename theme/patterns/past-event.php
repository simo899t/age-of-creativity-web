<?php
/**
 * Title: Past event
 * Slug: aoc/past-event
 * Categories: aoc
 * Keywords: past event, previous, archive, workshop, seminar, report, recap
 * Description: A ruled entry for an event that has taken place: the date on the left, then the title, place, a short account and optional photos. Put the newest at the top; duplicate an entry to add another.
 */
?>
<!-- wp:columns {"className":"aoc-past-event","style":{"spacing":{"blockGap":{"left":"0"}}}} -->
<div class="wp-block-columns aoc-past-event">
  <!-- wp:column {"width":"41.66%"} -->
  <div class="wp-block-column" style="flex-basis:41.66%">
    <!-- wp:paragraph {"className":"aoc-past-event__date"} -->
    <p class="aoc-past-event__date">Day Month Year</p>
    <!-- /wp:paragraph -->
  </div>
  <!-- /wp:column -->

  <!-- wp:column {"width":"58.34%"} -->
  <div class="wp-block-column" style="flex-basis:58.34%">
    <!-- wp:heading {"level":2} -->
    <h2 class="wp-block-heading">Name of the event</h2>
    <!-- /wp:heading -->
    <!-- wp:paragraph {"className":"aoc-fact"} -->
    <p class="aoc-fact"><strong>Place</strong>Where it took place</p>
    <!-- /wp:paragraph -->
    <!-- wp:paragraph -->
    <p>A short account of the event: what was discussed, who took part, and what came out of it. Add links to slides, recordings or photos if there are any.</p>
    <!-- /wp:paragraph -->
    <!-- wp:gallery {"linkTo":"none","sizeSlug":"large","className":"aoc-past-event__images"} -->
    <figure class="wp-block-gallery has-nested-images columns-default is-cropped aoc-past-event__images"></figure>
    <!-- /wp:gallery -->
  </div>
  <!-- /wp:column -->
</div>
<!-- /wp:columns -->
