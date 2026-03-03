const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push('PAGEERROR: ' + err.message));

  await page.goto('https://timelordraps.github.io/race-to-walk-again/sim/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);

  await page.screenshot({ path: 'audit/screenshots_live/sim_desktop.png', fullPage: false });

  const canvasInfo = await page.evaluate(() => {
    const c = document.getElementById('simCanvas');
    if (!c) return { exists: false };
    const ctx = c.getContext('2d');
    const id = ctx.getImageData(0, 0, c.width, c.height);
    let nonBlack = 0;
    for (let i = 0; i < id.data.length; i += 4) {
      if (id.data[i] > 5 || id.data[i+1] > 5 || id.data[i+2] > 5) nonBlack++;
    }
    return {
      exists: true,
      width: c.width,
      height: c.height,
      totalPixels: c.width * c.height,
      nonBlackPixels: nonBlack,
      pctFilled: (nonBlack / (c.width * c.height) * 100).toFixed(1)
    };
  });
  console.log('Canvas:', JSON.stringify(canvasInfo, null, 2));

  const layout = await page.evaluate(() => {
    const app = document.querySelector('.app');
    const left = document.querySelector('.panel-left');
    const right = document.querySelector('.panel-right');
    const canvas = document.querySelector('.canvas-area');
    return {
      appGrid: window.getComputedStyle(app).gridTemplateColumns,
      leftWidth: left ? left.offsetWidth : null,
      canvasWidth: canvas ? canvas.offsetWidth : null,
      rightWidth: right ? right.offsetWidth : null,
      bodyW: document.body.scrollWidth,
      viewportW: document.documentElement.clientWidth,
      bodyH: document.body.scrollHeight,
      viewportH: document.documentElement.clientHeight,
      overflow: document.body.scrollWidth > document.documentElement.clientWidth,
    };
  });
  console.log('Layout:', JSON.stringify(layout, null, 2));

  // Check for visual artifacts - test if the tissue map rendered with correct colors
  const colorSample = await page.evaluate(() => {
    const c = document.getElementById('simCanvas');
    if (!c || c.width === 0) return null;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    // Sample center, corners, and quadrants
    const samples = [];
    const positions = [
      [w/2, h/2, 'center'],
      [w/4, h/4, 'top-left-q'],
      [3*w/4, h/4, 'top-right-q'],
      [w/4, 3*h/4, 'bottom-left-q'],
      [3*w/4, 3*h/4, 'bottom-right-q'],
      [10, 10, 'corner-tl'],
      [w-10, h-10, 'corner-br'],
    ];
    for (const [x, y, label] of positions) {
      const px = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
      samples.push({ pos: label, r: px[0], g: px[1], b: px[2], a: px[3] });
    }
    return samples;
  });
  console.log('Color samples:', JSON.stringify(colorSample, null, 2));

  // Mobile check
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'audit/screenshots_live/sim_mobile.png', fullPage: true });

  const mobileLayout = await page.evaluate(() => {
    const app = document.querySelector('.app');
    const canvas = document.querySelector('.canvas-area');
    const canvasEl = document.getElementById('simCanvas');
    return {
      appGrid: window.getComputedStyle(app).gridTemplateColumns,
      canvasAreaHeight: canvas ? canvas.offsetHeight : null,
      canvasAreaWidth: canvas ? canvas.offsetWidth : null,
      canvasActual: canvasEl ? { w: canvasEl.width, h: canvasEl.height } : null,
      scrollWidth: document.body.scrollWidth,
      viewportW: document.documentElement.clientWidth,
      overflow: document.body.scrollWidth > document.documentElement.clientWidth,
      spineVisible: document.querySelector('.spine-visual') ? document.querySelector('.spine-visual').offsetHeight : 0,
    };
  });
  console.log('Mobile layout:', JSON.stringify(mobileLayout, null, 2));

  // Check nav link
  const navLink = await page.evaluate(() => {
    const link = document.querySelector('.home-link');
    return link ? { text: link.textContent.trim(), href: link.getAttribute('href') } : null;
  });
  console.log('Nav link:', JSON.stringify(navLink));

  console.log('JS Errors:', errors.length ? errors.join('\n') : 'None');

  await browser.close();
})();
