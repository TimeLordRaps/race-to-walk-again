/**
 * Record a walkthrough video of the Acoustrode Simulator
 * Uses Playwright's built-in video recording.
 * Output: audit/sim_walkthrough.webm
 */
const { chromium } = require('playwright');
const path = require('path');

const SIM_URL = 'file:///' + path.resolve(__dirname, '..', 'sim', 'index.html').replace(/\\/g, '/');
const VIDEO_DIR = path.resolve(__dirname, 'videos');

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  const browser = await chromium.launch({ headless: true });

  // ── Desktop walkthrough ──────────────────────────────────────
  console.log('Recording desktop walkthrough...');
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 900 } },
  });
  const page = await ctx.newPage();

  await page.goto(SIM_URL, { waitUntil: 'domcontentloaded' });
  await sleep(3000); // let initial sim run + render
  console.log('  Page loaded, initial T6 sim rendered');

  // 1. Show the tissue view (default)
  await sleep(1500);

  // 2. Switch to Acoustic view
  console.log('  Switching to Acoustic view...');
  await page.click('#viewTabs .view-tab[data-view="acoustic"]');
  await sleep(1500);

  // 3. Switch to Electric view
  console.log('  Switching to Electric view...');
  await page.click('#viewTabs .view-tab[data-view="electric"]');
  await sleep(1500);

  // 4. Switch to Focus (beat) view
  console.log('  Switching to Focus view...');
  await page.click('#viewTabs .view-tab[data-view="beat"]');
  await sleep(1500);

  // 5. Back to tissue
  console.log('  Back to Tissue view...');
  await page.click('#viewTabs .view-tab[data-view="tissue"]');
  await sleep(1000);

  // 6. Change injury level to C5 (cervical)
  console.log('  Changing to C5...');
  const c5Btn = await page.locator('.vertebra-btn', { hasText: 'C5' });
  await c5Btn.scrollIntoViewIfNeeded();
  await c5Btn.click();
  await sleep(3000); // wait for sim to complete

  // 7. Check Focus view on C5
  console.log('  Focus view on C5...');
  await page.click('#viewTabs .view-tab[data-view="beat"]');
  await sleep(2000);

  // 8. Change to L2 (lumbar)
  console.log('  Changing to L2...');
  await page.click('#viewTabs .view-tab[data-view="tissue"]');
  await sleep(500);
  const l2Btn = await page.locator('.vertebra-btn', { hasText: 'L2' });
  await l2Btn.scrollIntoViewIfNeeded();
  await l2Btn.click();
  await sleep(3000);

  // 9. Adjust transducer elements to 8
  console.log('  Setting elements to 8...');
  await page.evaluate(() => {
    const slider = document.getElementById('nElements');
    slider.value = 8;
    slider.dispatchEvent(new Event('input'));
  });
  await sleep(500);

  // 10. Adjust frequency to 2.0 MHz
  console.log('  Setting frequency to 2.0 MHz...');
  await page.evaluate(() => {
    const slider = document.getElementById('acFreq');
    slider.value = 2.0;
    slider.dispatchEvent(new Event('input'));
  });
  await sleep(500);

  // 11. Run with new params
  console.log('  Running simulation with new params...');
  await page.click('#runBtn2');
  await sleep(3000);

  // 12. Show Focus view with new params
  console.log('  Focus view with 8 elements, 2MHz...');
  await page.click('#viewTabs .view-tab[data-view="beat"]');
  await sleep(2000);

  // 13. Hover over the canvas to show coordinates
  console.log('  Hovering over canvas center...');
  const canvasBox = await page.locator('#simCanvas').boundingBox();
  if (canvasBox) {
    await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    await sleep(1000);
    // Hover over different tissue zones
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.25, canvasBox.y + canvasBox.height * 0.5);
    await sleep(800);
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.5, canvasBox.y + canvasBox.height * 0.3);
    await sleep(800);
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.75, canvasBox.y + canvasBox.height * 0.7);
    await sleep(800);
  }

  // 14. Toggle grid off
  console.log('  Toggling grid off...');
  await page.click('#showGrid');
  await sleep(1000);

  // 15. Toggle transducers off
  console.log('  Toggling transducers off...');
  await page.click('#showElements');
  await sleep(1000);

  // 16. Back to tissue, clean view
  console.log('  Clean tissue view...');
  await page.click('#viewTabs .view-tab[data-view="tissue"]');
  await sleep(1500);

  // 17. Reset
  console.log('  Resetting to defaults...');
  await page.click('#resetBtn');
  await sleep(3000);

  // Done — close context (this finalizes the video)
  console.log('  Closing and saving video...');
  await page.close();
  await ctx.close();

  // ── Mobile walkthrough ────────────────────────────────────────
  console.log('\nRecording mobile walkthrough...');
  const mCtx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    recordVideo: { dir: VIDEO_DIR, size: { width: 375, height: 812 } },
  });
  const mPage = await mCtx.newPage();

  await mPage.goto(SIM_URL, { waitUntil: 'domcontentloaded' });
  await sleep(3000);
  console.log('  Mobile page loaded');

  // 1. Show dropdown and change level
  console.log('  Changing level via dropdown to C5...');
  await mPage.selectOption('#levelDropdown', 'C5');
  await sleep(3000);

  // 2. Switch views
  console.log('  Switching to Focus view...');
  await mPage.click('.quick-controls .view-tab[data-view="beat"]');
  await sleep(2000);

  // 3. Run again
  console.log('  Running sim...');
  await mPage.click('#runBtn');
  await sleep(3000);

  // 4. Scroll down to see results
  console.log('  Scrolling to results...');
  await mPage.evaluate(() => window.scrollTo({ top: 800, behavior: 'smooth' }));
  await sleep(2000);

  // 5. Open advanced controls
  console.log('  Opening advanced controls...');
  const advToggle = await mPage.locator('#advancedToggle');
  await advToggle.scrollIntoViewIfNeeded();
  await advToggle.click();
  await sleep(1500);

  // 6. Scroll through advanced controls
  console.log('  Scrolling through advanced controls...');
  await mPage.evaluate(() => window.scrollTo({ top: 1200, behavior: 'smooth' }));
  await sleep(2000);

  // 7. Scroll back to top
  console.log('  Scrolling back to top...');
  await mPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(2000);

  console.log('  Closing and saving mobile video...');
  await mPage.close();
  await mCtx.close();

  await browser.close();

  console.log('\n=== Done ===');
  console.log('Videos saved to:', VIDEO_DIR);
  console.log('(Playwright saves as .webm files with auto-generated names)');
})();
