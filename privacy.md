---
layout: default
title: Privacy - Flisk CLI
description: "How flisk.sh handles data: cookieless Flisk Analytics, no accounts, no advertising trackers, static pages served by GitHub Pages behind Cloudflare."
permalink: /privacy/
---

<div class="aw">
  <section class="aw-subhero">
    <div class="aw-subhero-grid">
      <h1>Privacy at <span class="aw-accent">flisk.sh</span></h1>
      <p class="aw-subhero-sub">This website has no accounts, no sign-in, no cookies and no advertising trackers. It measures visits with Flisk Analytics, our own cookieless tool.</p>
    </div>
  </section>

  <section class="aw-section" style="padding-top: 0;">
    <div class="aw-wrap">
      <p class="aw-lead">The short version: reading this site does not require identifying yourself, and nothing you type into the site is sent anywhere, because the site has no forms that submit data.</p>

      <h2>Analytics</h2>
      <p>We use Flisk Analytics, our own analytics service at <code>analytics.flisk.si</code>, to understand which pages are read and which links are used. It sets no cookies. A pageview records the path, the referrer, UTM campaign parameters and a random tab identifier kept in <code>sessionStorage</code> (key <code>_fa</code>) until the browser tab closes, which is browser storage, not a cookie; it is not linked to a name, an email address or an account. Click measurements record a position on the page, the page height and window width, a short label of the element clicked, the id of the page section around it, where a clicked link goes (never its query string), and for a click on plain text its first words; never the contents of an input field. How far down a page each view scrolls is recorded once per view, as a share of the page. Clicks on some buttons are also counted by name, with the page they happened on. To stop your browser being counted, open the site with <code>#flisk-ignore</code> at the end of the address; this stores one setting in <code>localStorage</code>, and <code>#flisk-count</code> removes it.</p>
      <p>The analytics script respects the browser's Do Not Track setting and Global Privacy Control; when either is on, click and scroll measurement is skipped. It also ignores visits from automated browsers and preview frames. No data from this site is sold or shared with advertisers, and there are no third-party advertising or social tracking scripts on the page.</p>

      <h2>Who runs Flisk, and your rights</h2>
      <p>This page covers only what is particular to flisk.sh. Who runs Flisk, what is the same on every Flisk product, how long data is kept, who receives it, transfers outside your country, your rights under the GDPR, the LGPD and California law, and how to complain to an authority are on the shared <a href="https://flisk.si/privacy/">privacy notice at flisk.si</a>. The <a href="https://flisk.si/terms/">shared terms</a> apply to this site too.</p>

      <h2>Hosting and server logs</h2>
      <p>The site is a set of static files hosted on GitHub Pages, with Cloudflare in front of the <code>flisk.sh</code> domain to add security headers and content negotiation. GitHub and Cloudflare process ordinary request data such as IP address, user agent and requested URL to deliver the site and protect it from abuse, under their own privacy terms. We do not build user profiles from those logs.</p>

      <h2>Third-party resources</h2>
      <p>Pages use the Flisk Sans typeface, which loads from GitHub (raw.githubusercontent.com, with its stylesheet from flisk.si), so GitHub receives your IP address. The JetBrains Mono typeface, used for code, loads from GitHub the same way. They load icons and scripts from jsDelivr and cdnjs, badges from Product Hunt, Toolradar and DevHunt, and on the home page a badge from PeerPush. Those services see the request your browser makes, including your IP address, as with any embedded resource. The Flisk CLI installer and npm packages are separate downloads with their own behaviour; the CLI runs on your machine and does not send your project's code to us.</p>

      <h2>Email</h2>
      <p>If you write to <a href="mailto:hello@flisk.sh">hello@flisk.sh</a>, we receive your email address and whatever you include in the message, and we use it to answer you. We do not add you to a mailing list without asking.</p>

      <h2>Your choices and contact</h2>
      <p>You can block the analytics script with any content blocker without affecting the site, and Do Not Track and Global Privacy Control are honoured. For a question about this policy or a request about an email you sent us, write to <a href="mailto:hello@flisk.sh">hello@flisk.sh</a>. More ways to reach us are on the <a href="/contact/">contact page</a>.</p>

      <p class="aw-docs-foot">Last updated 29 December 2026.</p>
    </div>
  </section>
</div>
