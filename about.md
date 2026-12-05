---
layout: default
title: About - Flisk CLI
description: "About Flisk CLI: an open-source, MIT-licensed tool that runs a multi-service app on your laptop with one command and gives AI coding agents the controls to start, check and fix it."
permalink: /about/
---

<div class="aw">
  <section class="aw-subhero">
    <div class="aw-subhero-grid">
      <h1>About <span class="aw-accent">Flisk</span></h1>
      <p class="aw-subhero-sub">Flisk CLI runs your whole multi-service app on your laptop with one command, and gives AI coding agents the controls to start it, read its health and logs, and fix what breaks.</p>
    </div>
  </section>

  <section class="aw-section" style="padding-top: 0;">
    <div class="aw-wrap">
      <p class="aw-lead">Flisk is a local development tool. It starts every service and database of an app on your machine from a Compose file or one <code>service.json</code> per service, built on plain Docker and Tilt. It is not a deploy tool: production stays on Helm.</p>

      <h2>What it is for</h2>
      <p>A modern app is many services: an API, a frontend, a database, a queue, a worker. Flisk describes each one once and generates the Dockerfiles, Compose files, Vite and TypeScript config, Traefik routes, Postgres and NATS wiring and other stack-wide artifacts from that description. <code>flisk up</code> then builds and starts the stack, watches it for changes and opens the routed local URLs. The same stack runs on every developer machine, so onboarding stops depending on a setup wiki.</p>
      <p>An MCP server, started with <code>flisk mcp</code>, exposes <code>doctor</code>, <code>up</code>, <code>down</code>, <code>status</code>, <code>logs</code> and <code>resource_list</code> to an AI coding agent such as Claude Code, Cursor or Codex. The agent can start the app, read what failed and make the fix, instead of asking a person to copy terminal output into a chat.</p>

      <h2>Open source and licensing</h2>
      <p>The core of Flisk is open source under the MIT license, developed in the <a href="https://github.com/flisk-sh" target="_blank" rel="noopener">flisk-sh GitHub organization</a> and published on npm as <a href="https://www.npmjs.com/package/@flisk-sh/flisk" target="_blank" rel="noopener"><code>@flisk-sh/flisk</code></a>. Every file Flisk generates is open-standard Docker, TypeScript or Starlark, so leaving Flisk never means losing the stack. The free tier needs no license key and costs nothing; Premium and Enterprise licenses add optional extras.</p>

      <h2>This website</h2>
      <p>The site is a static Jekyll site served by GitHub Pages, with a Cloudflare Worker in front of the domain for security headers and content negotiation. It uses Flisk Analytics, our own cookieless analytics, described in the <a href="/privacy/">privacy page</a>. The full source of the CLI and its documentation lives on GitHub.</p>

      <h2>Get in touch</h2>
      <p>Questions, bug reports and contributions are welcome. Write to <a href="mailto:hello@flisk.sh">hello@flisk.sh</a> or use the channels on the <a href="/contact/">contact page</a>.</p>
    </div>
  </section>
</div>
