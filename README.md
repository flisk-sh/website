# Flisk CLI Website

The official website for Flisk CLI. Start your services on your machine; no deploy or Compose file required.

## About

This is a Jekyll-based static site for Flisk CLI. The site features:

- 🎨 Modern Bootstrap 5 design
- 📱 Fully responsive layout
- 🔥 Dark/light theme ready
- 📝 Comprehensive documentation
- 🏎️ Fast performance (static site)

## Quick Start

### Prerequisites

- Ruby 3.3 with Bundler (`.ruby-version` says 3.3, and CI uses 3.3). The Ruby that ships with macOS (2.6) is too old: `Gemfile.lock` pins Bundler 2.6.9, which needs Ruby 3.1 or newer. Install 3.3 with rbenv, asdf or mise, or use the Docker command below.
- Node.js 18+ (optional, for this website's asset build; the Flisk CLI npm package requires 22.12+)

### Installation

```bash
# Clone the repository
git clone https://github.com/flisk-sh/website.git
cd website

# Install Ruby dependencies
bundle install

# Start local server
bundle exec jekyll serve --livereload
```

Visit `http://localhost:4000` to view the site.

### Checking your change

```bash
scripts/check.sh
```

This is the command CI runs: all Node tests (claims, corner radius, llms sync, docs Ask AI search), the Ruby tests, the Jekyll build and the built-page checks. Set `SKIP_SYNC_CHECK=1` when you are offline.

In particular, `scripts/check-claims.mjs` verifies that rendered pages and docs do not use unverified benchmark or marketing wording forbidden by the claims registry (`flisk-sh/flisk-cli` `docs/claims.md`), does not describe the 14-service warm-start timing as a cold start, and keeps `@grok bubbles` instructions in `llms.txt` and `llms-full.txt` valid.

No Ruby on your machine? Build or serve the site in a `ruby:3.3` container:

```bash
# Build into _site/
docker run --rm -v "$PWD":/site -w /site ruby:3.3 sh -c 'bundle install && bundle exec jekyll build'

# Serve on http://localhost:4000
docker run --rm -p 4000:4000 -v "$PWD":/site -w /site ruby:3.3 sh -c 'bundle install && bundle exec jekyll serve --host 0.0.0.0'
```

### Building for Production

```bash
# Build the site
bundle exec jekyll build

# The built site will be in `_site/` directory
```

## Project Structure

```
website/
├── _layouts/           # Jekyll layouts
│   └── default.html    # Main layout with navigation and footer
├── _includes/          # Reusable components
│   ├── navigation.html # Site navigation
│   └── footer.html   # Site footer
├── _sass/              # SCSS stylesheets (optional)
├── assets/             # Static assets
│   ├── css/          # Stylesheets
│   │   └── style.css # Main stylesheet
│   ├── js/           # JavaScript files
│   │   └── main.js   # Main JavaScript
│   └── images/       # Images
├── docs/               # Documentation pages
├── features/           # Features page
├── compare/            # Comparison page
├── sandbox/            # Public interactive browser Flisk CLI sandbox
├── waiting/            # Public "Waiting for MVP?" setup-cost calculator
├── index.html          # Homepage
├── _config.yml         # Jekyll configuration
├── Gemfile             # Ruby dependencies
└── README.md           # This file
```

## Design System

The site uses a custom design system with:

### Colors
- Primary: `#22C55E` (Purple)
- Background: `#fafafa` (Light gray)
- Text: `#18181b` (Near black)

### Typography
- Display and body: Flisk Sans (flisk-sh/flisk-themes, linked from `https://flisk.si/assets/fonts/flisk-sans.css`, no copy here; headlines 450, letter-spacing -0.016em)
- Mono: JetBrains Mono, from the same stylesheet (flisk-themes ADR 0003)

### Components
- Cards with hover effects
- Feature comparison tables
- Code blocks with syntax highlighting
- Responsive navigation

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for prerequisites, setup steps, the validation workflow, branch and pull request conventions, and commit message guidelines.

## License

MIT License - see LICENSE file for details.

---

Built with ❤️ for developers who just want to write code.

<img src='https://raw.githubusercontent.com/flisk-sh/flisk-emoji/main/png/flisk-thunder-64.png' width='20' alt='flisk'> Using Flisk in Slack or Discord? Get the [Flisk green thunder emoji](https://github.com/flisk-sh/flisk-emoji) (SVG and PNG, MIT).
