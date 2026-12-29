/* Editor view of the Creators timeline block. The real timeline is drawn on
   the live site; in the editor we show a summary card with links to where
   its content is managed, plus a few text settings in the sidebar. */
(function (wp) {
  var el = wp.element.createElement;
  var __ = wp.i18n.__;
  var be = wp.blockEditor;
  var c = wp.components;

  wp.blocks.registerBlockType('aoc/timeline', {
    edit: function (props) {
      var a = props.attributes;
      var set = props.setAttributes;
      var admin = (window.aocTimelineEditor && window.aocTimelineEditor.admin) || '/wp-admin/';
      var count = window.aocTimelineEditor ? window.aocTimelineEditor.count : null;

      return el('div', be.useBlockProps({ className: 'aoc-tl-editor' }),
        el(be.InspectorControls, null,
          el(c.PanelBody, { title: __('Timeline text', 'aoc') },
            el(c.ToggleControl, {
              label: __('Show the project title above the timeline', 'aoc'),
              checked: a.showTitle,
              onChange: function (v) { set({ showTitle: v }); }
            }),
            el(c.TextControl, {
              label: __('Small line above the title', 'aoc'),
              value: a.kicker,
              onChange: function (v) { set({ kicker: v }); }
            }),
            el(c.TextareaControl, {
              label: __('Headline question', 'aoc'),
              value: a.question,
              onChange: function (v) { set({ question: v }); }
            }),
            el(c.TextareaControl, {
              label: __('Note about the data, shown under the picture', 'aoc'),
              value: a.note,
              onChange: function (v) { set({ note: v }); }
            }),
            el('p', { className: 'components-base-control__help' },
              __('The title comes from Settings → General (Site Title).', 'aoc'))
          )
        ),
        el('div', { className: 'aoc-tl-editor__card' },
          el('svg', { viewBox: '0 0 120 40', width: 120, height: 40, 'aria-hidden': true },
            el('circle', { cx: 22, cy: 14, r: 7, fill: '#E07E3C', fillOpacity: 0.35, stroke: '#E07E3C' }),
            el('circle', { cx: 46, cy: 26, r: 9, fill: '#789D4A', fillOpacity: 0.35, stroke: '#789D4A' }),
            el('circle', { cx: 72, cy: 12, r: 6, fill: '#D05A57', fillOpacity: 0.35, stroke: '#D05A57' }),
            el('circle', { cx: 96, cy: 25, r: 8, fill: '#7A6040', fillOpacity: 0.35, stroke: '#7A6040' })
          ),
          el('strong', null, __('Creators timeline', 'aoc')),
          el('p', null,
            count === null ? __('The interactive picture of creators is shown here on the live site.', 'aoc')
              : wp.i18n.sprintf(__('The interactive picture of %d creators is shown here on the live site.', 'aoc'), count)),
          el('p', { className: 'aoc-tl-editor__links' },
            el('a', { href: admin + 'edit.php?post_type=aoc_creator', target: '_blank' }, __('Edit creators', 'aoc')),
            ' · ',
            el('a', { href: admin + 'edit-tags.php?taxonomy=aoc_field&post_type=aoc_creator', target: '_blank' }, __('Fields & eras', 'aoc')),
            ' · ',
            el('a', { href: admin + 'edit.php?post_type=aoc_creator&page=aoc-timeline', target: '_blank' }, __('Timeline settings', 'aoc'))
          )
        )
      );
    },
    save: function () { return null; }
  });
})(window.wp);
