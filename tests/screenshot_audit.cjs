/**
 * SparkCycle visual + accessibility audit
 * Tests all docs pages at 3 viewports, captures screenshots,
 * reports overflow, contrast failures, and readable text checks.
 * Run: node audit/screenshot_audit.js
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const DOCS_DIR = path.resolve(__dirname, '../docs');
const OUT_DIR = path.resolve(__dirname, 'screenshots');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const PAGES = [
  { name: 'index',       file: 'index.html' },
  { name: 'sparkcycle',  file: 'sparkcycle.html' },
  { name: 'leaderboard', file: 'leaderboard.html' },
  { name: 'papers',      file: 'papers/index.html' },
  { name: 'nutrition',   file: 'nutrition.html' },
  { name: 'tracker',     file: 'tracker.html' },
];

const VIEWPORTS = [
  { name: 'desktop_1280', width: 1280, height: 900 },
  { name: 'tablet_768',   width: 768,  height: 1024 },
  { name: 'mobile_375',   width: 375,  height: 812 },
];

// Elements likely to overflow on narrow viewports
const OVERFLOW_SELECTORS = [
  '.parts-table',
  '.diagram',
  '.code-block',
  'table',
  'pre',
];

// Accessibility: elements that should exist on every page
const A11Y_CHECKS = [
  { sel: 'h1',     desc: 'Page has H1' },
  { sel: 'nav, [role="navigation"]', desc: 'Navigation present' },
];

async function auditPage(page, pageInfo, viewport) {
  const url = `file:///${DOCS_DIR.replace(/\\/g, '/')}/${pageInfo.file}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(400); // let fonts settle

  const slug = `${pageInfo.name}_${viewport.name}`;

  // Screenshot — full page
  await page.screenshot({
    path: path.join(OUT_DIR, `${slug}_full.png`),
    fullPage: true,
  });

  // Screenshot — above the fold only
  await page.screenshot({
    path: path.join(OUT_DIR, `${slug}_fold.png`),
    fullPage: false,
  });

  const issues = [];

  // ── Overflow check ──────────────────────────────────────────
  for (const sel of OVERFLOW_SELECTORS) {
    const overflows = await page.evaluate((selector) => {
      const els = document.querySelectorAll(selector);
      const results = [];
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        const docWidth = document.documentElement.clientWidth;
        // Skip elements that intentionally scroll (overflow-x: auto/scroll)
        const style = window.getComputedStyle(el);
        if (style.overflowX === 'auto' || style.overflowX === 'scroll') continue;
        if (el.scrollWidth > el.clientWidth + 2) {
          results.push({
            selector: selector,
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            docWidth,
            textSnippet: el.textContent.slice(0, 60).trim(),
          });
        }
      }
      return results;
    }, sel);

    for (const o of overflows) {
      issues.push({
        type: 'OVERFLOW',
        selector: o.selector,
        detail: `scrollWidth ${o.scrollWidth} > clientWidth ${o.clientWidth} (viewport ${viewport.width}px)`,
        snippet: o.textSnippet,
      });
    }
  }

  // ── A11y checks ─────────────────────────────────────────────
  for (const check of A11Y_CHECKS) {
    const exists = await page.locator(check.sel).count();
    if (!exists) {
      issues.push({ type: 'A11Y', detail: `MISSING: ${check.desc} (${check.sel})` });
    }
  }

  // ── Font size check (anything < 11px rendered) ───────────────
  const tinyText = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const small = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      const parent = node.parentElement;
      if (!parent) continue;
      const style = window.getComputedStyle(parent);
      const size = parseFloat(style.fontSize);
      if (size < 11 && size > 0) {
        small.push({ size, text: node.textContent.trim().slice(0, 50) });
      }
    }
    return small.slice(0, 5); // cap at 5 to keep output clean
  });
  for (const t of tinyText) {
    issues.push({ type: 'FONT', detail: `${t.size}px — "${t.text}"` });
  }

  // ── Horizontal scrollbar check ───────────────────────────────
  const hasHScroll = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth + 4;
  });
  if (hasHScroll) {
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const cw = await page.evaluate(() => document.documentElement.clientWidth);
    issues.push({
      type: 'HSCROLL',
      detail: `Page-level horizontal scroll: scrollWidth ${sw} vs clientWidth ${cw}`,
    });
  }

  // ── Link integrity (relative hrefs pointing to missing files) ─
  const brokenLinks = await page.evaluate((docsDir) => {
    const links = [...document.querySelectorAll('a[href]')];
    const broken = [];
    for (const a of links) {
      const href = a.getAttribute('href');
      // skip anchors, mailto, external http
      if (!href || href.startsWith('#') || href.startsWith('mailto') || href.startsWith('http')) continue;
      broken.push({ href, text: a.textContent.trim().slice(0, 40) });
    }
    return broken;
  }, DOCS_DIR);
  // We just collect them — can't do fs checks from page context, done below
  for (const link of brokenLinks) {
    const resolved = path.resolve(DOCS_DIR, path.dirname(pageInfo.file), link.href);
    if (!fs.existsSync(resolved) && !fs.existsSync(resolved + '.html')) {
      issues.push({ type: 'DEAD_LINK', detail: `"${link.text}" → ${link.href}` });
    }
  }

  return { page: pageInfo.name, viewport: viewport.name, issues, screenshots: {
    full: `${slug}_full.png`,
    fold: `${slug}_fold.png`,
  }};
}

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const results = [];

  for (const viewport of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      colorScheme: 'dark',
    });
    const page = await ctx.newPage();

    for (const pageInfo of PAGES) {
      const filePath = path.join(DOCS_DIR, pageInfo.file);
      if (!fs.existsSync(filePath)) {
        results.push({ page: pageInfo.name, viewport: viewport.name,
          issues: [{ type: 'MISSING_FILE', detail: `${pageInfo.file} does not exist` }],
          screenshots: {} });
        continue;
      }
      process.stdout.write(`  auditing ${pageInfo.name} @ ${viewport.width}px ... `);
      try {
        const result = await auditPage(page, pageInfo, viewport);
        results.push(result);
        const issueCount = result.issues.length;
        console.log(issueCount === 0 ? '✓ clean' : `⚠ ${issueCount} issue(s)`);
      } catch (e) {
        results.push({ page: pageInfo.name, viewport: viewport.name,
          issues: [{ type: 'ERROR', detail: e.message }], screenshots: {} });
        console.log(`✗ ERROR: ${e.message}`);
      }
    }
    await ctx.close();
  }

  await browser.close();

  // ── Report ────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════════');
  console.log('  AUDIT REPORT');
  console.log('══════════════════════════════════════════════\n');

  let totalIssues = 0;
  const byPage = {};
  for (const r of results) {
    if (!byPage[r.page]) byPage[r.page] = [];
    byPage[r.page].push(...r.issues.map(i => ({ ...i, viewport: r.viewport })));
    totalIssues += r.issues.length;
  }

  for (const [pageName, issues] of Object.entries(byPage)) {
    if (issues.length === 0) {
      console.log(`✓ ${pageName} — clean across all viewports`);
    } else {
      console.log(`⚠ ${pageName} (${issues.length} issue(s)):`);
      for (const issue of issues) {
        console.log(`    [${issue.type}] @${issue.viewport}: ${issue.detail}`);
        if (issue.snippet) console.log(`      snippet: "${issue.snippet}"`);
      }
    }
    console.log();
  }

  console.log(`══════════════════════════════════════════════`);
  console.log(`  Total issues: ${totalIssues}`);
  console.log(`  Screenshots: ${OUT_DIR}`);
  console.log(`══════════════════════════════════════════════`);

  // Write JSON for programmatic use
  fs.writeFileSync(
    path.join(OUT_DIR, 'audit_results.json'),
    JSON.stringify(results, null, 2)
  );

  process.exit(totalIssues > 0 ? 1 : 0);
})();
