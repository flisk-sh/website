# frozen_string_literal: true

require "minitest/autorun"

# The analytics tracker lives in flisk-sh/analytics and is served from there. This site holds no copy of it
# (https://github.com/flisk-sh/analytics/blob/main/docs/adr/0001-one-host-serves-the-tracker.md).
class AnalyticsHostTest < Minitest::Test
  ROOT = File.expand_path("..", __dir__)
  SRC = 'src="https://analytics.flisk.si/a.js"'

  def test_pages_and_the_jekyll_installer_load_the_tracker_from_the_analytics_host
    assert_includes File.read(File.join(ROOT, "_includes/flisk-analytics.html")), SRC
    assert_includes File.read(File.join(ROOT, "install/jekyll")), SRC
  end

  def test_the_preview_of_a_pull_request_does_not_count_visits
    include_file = File.read(File.join(ROOT, "_includes/flisk-analytics.html"))
    assert_match(/unless jekyll\.environment == "preview".*a\.js.*endunless/m, include_file)
    assert_includes File.read(File.join(ROOT, ".github/workflows/preview-build.yml")), "JEKYLL_ENV: preview"
  end

  def test_no_copy_of_the_tracker_is_kept_here
    refute File.exist?(File.join(ROOT, "a.js"))
    refute File.exist?(File.join(ROOT, "h.js"))
  end
end
