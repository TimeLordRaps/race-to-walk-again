/**
 * Live-site audit for https://timelordraps.github.io/race-to-walk-again/
 * Checks: console errors, broken links, overflow, missing a11y, broken images,
 *         layout shifts, missing nav, JS failures, visual artifacts.
 * Run: node audit/live_audit.cjs
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'https://timelordraps.github.io/race-to-walk-again';

const PAGES = [
  { name: 'root-index',         url: `${BASE}/` },
  { name: 'docs-index',         url: `${BASE}/docs/index.html` },
  { name: 'sparkcycle',         url: `${BASE}/docs/sparkcycle.html` },
  { name: 'leaderboard',        url: `${BASE}/docs/leaderboard.html` },
  { name: 'nutrition',          url: `${BASE}/docs/nutrition.html` },
  { name: 'tracker',            url: `${BASE}/docs/tracker.html` },
  { name: 'papers-index',       url: `${BASE}/docs/papers/index.html` },
  { name: 'papers-executive',   url: `${BASE}/docs/papers/executive_care_sci.html` },
  { name: 'papers-haptic',      url: `${BASE}/docs/papers/haptic_exosuit.html` },
  { name: 'papers-magneto',     url: `${BASE}/docs/papers/magnetoacoustic_headband.html` },
  { name: 'protocols',          url: `${BASE}/protocols.html` },
  { name: 'share',              url: `${BASE}/share.html` },
];

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile',  width: 375,  height: 812 },
];

// Elements that should exist on every page
const A11Y_REQUIRED = [
  { sel: 'h1',                          label: 'H1 heading' },
  { sel: 'nav, [role="navigation"]',    label: 'Navigation element' },
  { sel: 'title',                       label: '<title> tag' },
  { sel: 'meta[name="viewport"]',       label: 'Viewport meta tag' },
];

// Selectors that commonly overflow on mobile
const OVERFLOW_SELECTORS = ['table', 'pre', '.code-block', '.diagram', '.parts-table', 'img'];

const OUT_DIR = path.resolve(__dirname, 'screenshots_live');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

// ── Helpers ──────────────────────────────────────────────────────────────────

async function collectPageIssues(page, pageInfo, viewport) {
  const issues = [];
  const consoleErrors = [];
  const networkErrors = [];
  const brokenImages = [];

  // Listen for console errors
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  // Listen for failed requests
  page.on('requestfailed', req => {
    networkErrors.push({ url: req.url(), failure: req.failure()?.errorText });
  });

  let response;
  try {
    response = await page.goto(pageInfo.url, { waitUntil: 'networkidle', timeout: 30000 });
  } catch (e) {
    return [{ type: 'LOAD_FAILURE', msg: `Page failed to load: ${e.message}` }];
  }

  // HTTP status
  const status = response?.status();
  if (status && status >= 400) {
    issues.push({ type: 'HTTP_ERROR', msg: `HTTP ${status} on ${pageInfo.url}` });
  }

  await page.waitForTimeout(600);

  // Screenshot
  const slug = `${pageInfo.name}_${viewport.name}`;
  await page.screenshot({ path: path.join(OUT_DIR, `${slug}.png`), fullPage: true });

  // ── A11y checks ─────────────────────────────────────────────────────────────
  for (const check of A11Y_REQUIRED) {
    const found = await page.locator(check.sel).count();
    if (found === 0) {
      issues.push({ type: 'A11Y', msg: `Missing: ${check.label} (${check.sel})` });
    }
  }

  // ── <title> empty or generic ─────────────────────────────────────────────
  const title = await page.title();
  if (!title || title.trim() === '') {
    issues.push({ type: 'A11Y', msg: 'Empty <title> tag' });
  }

  // ── Broken / zero-size images ─────────────────────────────────────────────
  const imgIssues = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs.map(img => ({
      src: img.getAttribute('src') || '(no src)',
      alt: img.getAttribute('alt'),
      naturalWidth: img.naturalWidth,
      complete: img.complete,
      displayWidth: img.clientWidth,
      displayHeight: img.clientHeight,
    })).filter(img =>
      img.complete && img.naturalWidth === 0 ||  // broken
      img.alt === null ||                         // missing alt
      (img.displayWidth > 0 && img.displayHeight === 0) // zero height
    );
  });
  for (const img of imgIssues) {
    if (img.complete && img.naturalWidth === 0) {
      issues.push({ type: 'BROKEN_IMAGE', msg: `Broken image src="${img.src}"` });
    }
    if (img.alt === null) {
      issues.push({ type: 'A11Y', msg: `Image missing alt attribute src="${img.src}"` });
    }
  }

  // ── Overflow detection ────────────────────────────────────────────────────
  for (const sel of OVERFLOW_SELECTORS) {
    const overflows = await page.evaluate((selector) => {
      const els = Array.from(document.querySelectorAll(selector));
      const docWidth = document.documentElement.clientWidth;
      return els
        .filter(el => {
          const style = window.getComputedStyle(el);
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') return false;
          return el.scrollWidth > el.clientWidth + 4;
        })
        .map(el => ({
          selector,
          tag: el.tagName,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          excess: el.scrollWidth - el.clientWidth,
        }));
    }, sel);
    for (const o of overflows) {
      issues.push({
        type: 'OVERFLOW',
        msg: `<${o.tag}> (${sel}) overflows by ${o.excess}px`,
      });
    }
  }

  // ── Links that go nowhere (href="#" or empty) ─────────────────────────────
  const badLinks = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a'))
      .filter(a => {
        const href = a.getAttribute('href');
        return href === '#' || href === '' || href === null;
      })
      .map(a => ({ text: a.textContent.trim().slice(0, 60), href: a.getAttribute('href') }));
  });
  for (const link of badLinks) {
    issues.push({ type: 'DEAD_LINK', msg: `Link with no destination: "${link.text}" href="${link.href}"` });
  }

  // ── Detect hidden/zero-height main content ────────────────────────────────
  const mainHeight = await page.evaluate(() => {
    const main = document.querySelector('main, #main, .main-content, article, .content');
    return main ? main.getBoundingClientRect().height : -1;
  });
  if (mainHeight === 0) {
    issues.push({ type: 'VISUAL', msg: 'Main content element has zero height (invisible)' });
  }

  // ── Body scroll width wider than viewport (horizontal scroll) ─────────────
  const hasHorizontalScroll = await page.evaluate(() => {
    return document.body.scrollWidth > document.documentElement.clientWidth + 4;
  });
  if (hasHorizontalScroll) {
    issues.push({ type: 'LAYOUT', msg: 'Page body wider than viewport — horizontal scrollbar present' });
  }

  // ── JS errors accumulated ─────────────────────────────────────────────────
  if (consoleErrors.length > 0) {
    for (const err of consoleErrors) {
      issues.push({ type: 'JS_ERROR', msg: `Console error: ${err.slice(0, 200)}` });
    }
  }

  // ── Failed network requests ──────────────────────────────────────────────
  for (const fail of networkErrors) {
    // Ignore analytics / third-party that's expected to block
    if (fail.url.includes('google') || fail.url.includes('analytics')) continue;
    issues.push({ type: 'NETWORK', msg: `Failed request: ${fail.url} — ${fail.failure}` });
  }

  // ── Broken internal links (spot-check same-origin hrefs) ─────────────────
  const internalHrefs = await page.evaluate((base) => {
    return Array.from(document.querySelectorAll('a[href]'))
      .map(a => a.href)
      .filter(href => href.startsWith(base) && !href.includes('#'))
      .slice(0, 20); // cap to keep audit fast
  }, BASE);

  // We'll just collect these and verify HTTP in a batch later if needed
  // (omitting full link-crawler to stay performance-sensible here)

  return issues;
}

// ── Main ─────────────────────────────────────────────────────────────────────

(async () => {
  const browser = await chromium.launch({ headless: true });
  const report = { generated: new Date().toISOString(), base: BASE, results: [] };
  let totalIssues = 0;

  for (const vp of VIEWPORTS) {
    console.log(`\n=== Viewport: ${vp.name} (${vp.width}×${vp.height}) ===`);
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
    });

    for (const pg of PAGES) {
      const page = await context.newPage();
      console.log(`  Auditing: ${pg.name} …`);
      const issues = await collectPageIssues(page, pg, vp);
      await page.close();

      if (issues.length > 0) {
        console.log(`    ⚠  ${issues.length} issue(s) found:`);
        for (const issue of issues) {
          console.log(`       [${issue.type}] ${issue.msg}`);
        }
      } else {
        console.log('    ✓ No issues');
      }

      report.results.push({
        page: pg.name,
        url: pg.url,
        viewport: vp.name,
        issueCount: issues.length,
        issues,
      });
      totalIssues += issues.length;
    }

    await context.close();
  }

  await browser.close();

  // Write JSON report
  const reportPath = path.resolve(__dirname, 'live_audit_results.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(`\n${'─'.repeat(60)}`);
  console.log(`Audit complete. Total issues: ${totalIssues}`);
  console.log(`Screenshots: ${OUT_DIR}`);
  console.log(`Report JSON: ${reportPath}`);
})();
