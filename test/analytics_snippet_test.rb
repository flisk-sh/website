# frozen_string_literal: true

require "minitest/autorun"

ROOT = File.expand_path("..", __dir__) unless defined?(ROOT)

# a.js is a copy of public/a.js in flisk-sh/analytics, where its behaviour is tested. These checks keep the promises
# the copy here makes to visitors: no cookies, localStorage only for the opt-out a visitor chooses, clicks sent only without Do Not Track or Global Privacy Control,
# and a form field labelled by its kind, never by what is typed in it.
class AnalyticsSnippetTest < Minitest::Test
  def source
    @source ||= File.read(File.join(ROOT, "a.js"))
  end

  def test_sends_pageviews_and_the_click_map_to_flisk_analytics
    assert_includes source, "e: 'clicks'"
    assert_includes source, "k: c ? 'ctl' : 'dead'"
    assert_includes source, "navigator.sendBeacon"
  end

  def test_click_map_respects_do_not_track_and_global_privacy_control
    assert_includes source, "navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl"
  end

  def test_sends_nothing_inside_the_analytics_heatmap_preview
    # The heatmap opens a page as #flisk-preview; that is not a visit.
    assert_includes source, "flisk-preview"
    assert_operator source.index("flisk-preview"), :<, source.index("sendBeacon")
  end

  def test_never_reads_what_is_typed_or_sets_a_cookie
    refute_match(/\.value\b/, source)
    refute_match(/document\.cookie/, source)
    # The one use: the flag a visitor sets with #flisk-ignore and clears with #flisk-count.
    assert_equal 1, source.scan("localStorage").size
    assert_equal ["f_no"], source.scan(/\bW\.(\w+)/).flatten.uniq
  end

  def test_scroll_depth_respects_do_not_track_and_global_privacy_control
    gate = source.index("navigator.doNotTrack != '1' && !navigator.globalPrivacyControl")
    assert_operator gate, :<, source.index("e: 'scroll'")
    assert_operator gate, :<, source.index("addEventListener('scroll'")
  end

  def test_scroll_depth_skips_a_reload_and_counts_a_view_once
    # A reload sends no pageview, so it sends no scroll depth either.
    assert_includes source, "sp = !R && location.pathname"
    # After a tab switch, a deeper depth is sent with the one sent before (f), so the server moves the view, not adds one.
    assert_includes source, "if (m > S)"
    assert_includes source, "f: S"
  end

  def test_click_link_target_drops_the_query_and_page_text_skips_editable_fields
    assert_includes source, "o.a = a.host + a.pathname + a.hash"
    refute_match(/o\.a = [^;]*search/, source)
    assert_includes source, "!el.isContentEditable"
  end

  def test_tracker_reads_clicks_inside_shadow_dom
    js = File.read(File.expand_path("../a.js", __dir__))
    assert_equal 2, js.scan("composedPath()[0]").size
    refute_includes js, "e.target &&"
  end
end
