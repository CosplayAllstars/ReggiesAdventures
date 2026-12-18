/*
 * Reggie Inky admin: Media Library picker for the story image page.
 *
 * Each placeholder row has an "Upload or choose an image" button, a
 * "Remove assignment" button, a hidden attachment ID input, a thumbnail
 * preview and a source label. Picking an image fills those in; the
 * assignments are only stored when the page form is saved. Removing
 * an assignment clears the thumbnail preview straight away, so the
 * pending removal is obvious before saving.
 */
(function ($) {
    'use strict';

    $(document).on('click', '.reggie-inky-pick', function (e) {
        e.preventDefault();
        var button = $(this);
        var row = button.closest('tr');
        var input = row.find('.reggie-inky-id');
        var thumb = row.find('.reggie-inky-thumb');
        var source = row.find('.reggie-inky-source');

        var frame = wp.media({
            title: 'Choose an image',
            button: { text: 'Use this image' },
            multiple: false,
            library: { type: 'image' }
        });

        frame.on('select', function () {
            var attachment = frame.state().get('selection').first().toJSON();
            input.val(attachment.id);
            var url = attachment.url;
            if (attachment.sizes && attachment.sizes.thumbnail) {
                url = attachment.sizes.thumbnail.url;
            }
            thumb.html('<img src="' + url + '" alt="" />');
            source.text('Media Library, attachment ' + attachment.id);
        });

        frame.open();
    });

    $(document).on('click', '.reggie-inky-clear', function (e) {
        e.preventDefault();
        var row = $(this).closest('tr');
        row.find('.reggie-inky-id').val('0');
        row.find('.reggie-inky-thumb').text('No image assigned');
        row.find('.reggie-inky-source').text('Assignment removed. Save to apply; the plugin images folder file will be used, if there is one.');
    });
})(jQuery);
