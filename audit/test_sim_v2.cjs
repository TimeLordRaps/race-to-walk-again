const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const fileUrl = 'file:///' + path.resolve(__dirname, '..', 'sim', 'index.html').replace(/\\/g, '/');

  // === MOBILE TEST ===
  console.log('=== MOBILE (375x812) ===');
  const mPage = await browser.newPage({ viewport: { width: 375, height: 812 } });
  mPage.on('pageerror', err => errors.push('MOBILE: ' + err.message));
  await mPage.goto(fileUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await mPage.waitForTimeout(4000);

  const mInfo = await mPage.evaluate(() => {
    const dd = document.getElementById('levelDropdown');
    const qc = document.querySelector('.quick-controls');
    const canvas = document.querySelector('.canvas-area');
    const runBtn = document.getElementById('runBtn');
    const advToggle = document.getElementById('advancedToggle');
    const canvasEl = document.getElementById('simCanvas');
    return {
      dropdownExists: !!dd,
      dropdownOptions: dd ? dd.options.length : 0,
      dropdownValue: dd ? dd.value : null,
      quickControlsVisible: qc ? qc.offsetHeight > 0 : false,
      quickControlsTop: qc ? qc.getBoundingClientRect().top : null,
      canvasTop: canvas ? canvas.getBoundingClientRect().top : null,
      canvasHeight: canvas ? canvas.offsetHeight : null,
      canvasWidth: canvas ? canvas.offsetWidth : null,
      canvasRendered: canvasEl ? canvasEl.width > 0 && canvasEl.height > 0 : false,
      runBtnTop: runBtn ? runBtn.getBoundingClientRect().top : null,
      runBtnVisible: runBtn ? runBtn.getBoundingClientRect().top < 812 : false,
      advToggleExists: !!advToggle,
      scrollHeight: document.documentElement.scrollHeight,
      bodyOverflow: window.getComputedStyle(document.body).overflow,
      htmlOverflow: window.getComputedStyle(document.documentElement).overflow,
    };
  });
  console.log(JSON.stringify(mInfo, null, 2));
  await mPage.screenshot({ path: path.resolve(__dirname, 'screenshots_live', 'sim_mobile_v2.png'), fullPage: true });
  await mPage.close();

  // === DESKTOP TEST ===
  console.log('\n=== DESKTOP (1280x900) ===');
  const dPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  dPage.on('pageerror', err => errors.push('DESKTOP: ' + err.message));
  await dPage.goto(fileUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await dPage.waitForTimeout(4000);

  const dInfo = await dPage.evaluate(() => {
    const app = document.querySelector('.app');
    const left = document.querySelector('.panel-left');
    const right = document.querySelector('.panel-right');
    const canvas = document.querySelector('.canvas-area');
    const canvasEl = document.getElementById('simCanvas');
    const spine = document.querySelector('.spine-visual');
    const qc = document.querySelector('.quick-controls');
    return {
      gridCols: window.getComputedStyle(app).gridTemplateColumns,
      leftWidth: left ? left.offsetWidth : null,
      canvasWidth: canvas ? canvas.offsetWidth : null,
      rightWidth: right ? right.offsetWidth : null,
      canvasRendered: canvasEl ? { w: canvasEl.width, h: canvasEl.height } : null,
      spineVisible: spine ? spine.offsetHeight > 0 : false,
      quickControlsHidden: qc ? window.getComputedStyle(qc).display === 'none' : 'no-element',
    };
  });
  console.log(JSON.stringify(dInfo, null, 2));
  await dPage.screenshot({ path: path.resolve(__dirname, 'screenshots_live', 'sim_desktop_v2.png'), fullPage: false });
  await dPage.close();

  console.log('\nJS Errors:', errors.length ? errors.join('\n') : 'None');
  await browser.close();
})();
