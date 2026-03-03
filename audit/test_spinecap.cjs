const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });

  // ─── Desktop test ───
  console.log('=== Desktop test (1280×800) ===');
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:8765/sim/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  // Check for console errors
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

  // Check key elements exist
  const checks = {
    'crossCanvas': await page.$('#crossCanvas'),
    'sideCanvas': await page.$('#sideCanvas'),
    'timelineCanvas': await page.$('#timelineCanvas'),
    'capRow': await page.$('#capRow'),
    'levelTitle': await page.$('#levelTitle'),
    'playBtnD': await page.$('#playBtnD'),
    'levelSelectD': await page.$('#levelSelectD'),
    'chargerDock': await page.$('#chargerDock'),
  };
  for (const [name, el] of Object.entries(checks)) {
    console.log(`  ${name}: ${el ? 'OK' : 'MISSING'}`);
  }

  // Check canvases have non-zero size
  const crossSize = await page.$eval('#crossCanvas', c => ({ w: c.width, h: c.height }));
  console.log(`  crossCanvas size: ${crossSize.w}x${crossSize.h}`);
  const sideSize = await page.$eval('#sideCanvas', c => ({ w: c.width, h: c.height }));
  console.log(`  sideCanvas size: ${sideSize.w}x${sideSize.h}`);

  // Check caps rendered
  const capCount = await page.$$eval('.cap-card', cs => cs.length);
  console.log(`  SpineCap cards: ${capCount}`);

  // Check level title populated
  const title = await page.$eval('#levelTitle', e => e.textContent);
  console.log(`  Level title: "${title}"`);

  // Check dock slots
  const dockSlots = await page.$$eval('.dock-slot', ds => ds.length);
  console.log(`  Charger dock slots: ${dockSlots}`);

  // Check set buttons
  const setBtns = await page.$$eval('.set-btn', bs => bs.length);
  console.log(`  Set buttons: ${setBtns}`);

  // Test play button
  await page.click('#playBtnD');
  await page.waitForTimeout(500);
  const btnText = await page.$eval('#playBtnD', b => b.textContent);
  console.log(`  After play click: "${btnText}"`);

  // Let animation run briefly
  await page.waitForTimeout(1500);
  const phase = await page.$eval('#rPhase', e => e.textContent);
  console.log(`  Gait phase after animation: ${phase}`);

  // Pause
  await page.click('#playBtnD');

  // Change injury level to C5
  await page.selectOption('#levelSelectD', 'C5');
  await page.waitForTimeout(1000);
  const newTitle = await page.$eval('#levelTitle', e => e.textContent);
  const newCapCount = await page.$$eval('.cap-card', cs => cs.length);
  console.log(`  After C5 select: "${newTitle}", ${newCapCount} caps`);

  // Switch to Neural view
  await page.click('#viewTabs .view-tab[data-view="neural"]');
  await page.waitForTimeout(500);
  const viewActive = await page.$eval('#viewTabs .view-tab.active', t => t.dataset.view);
  console.log(`  Active view: ${viewActive}`);

  // Screenshot
  await page.screenshot({ path: 'audit/screenshots/spinecap_desktop.png', fullPage: false });
  console.log('  Screenshot saved: spinecap_desktop.png');

  // ─── Mobile test ───
  console.log('\n=== Mobile test (375×812) ===');
  const mPage = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await mPage.goto('http://localhost:8765/sim/index.html', { waitUntil: 'domcontentloaded' });
  await mPage.waitForTimeout(2000);

  const mCrossSize = await mPage.$eval('#crossCanvas', c => ({ w: c.width, h: c.height }));
  console.log(`  crossCanvas size: ${mCrossSize.w}x${mCrossSize.h}`);
  const mSideSize = await mPage.$eval('#sideCanvas', c => ({ w: c.width, h: c.height }));
  console.log(`  sideCanvas size: ${mSideSize.w}x${mSideSize.h}`);

  // Check play button visible
  const playVisible = await mPage.$eval('#playBtn', b => {
    const r = b.getBoundingClientRect();
    return r.height > 0 && r.y < 812;
  });
  console.log(`  Play button visible: ${playVisible}`);

  // Check level select visible
  const selVisible = await mPage.$eval('#levelSelect', s => {
    const r = s.getBoundingClientRect();
    return r.height > 0 && r.y < 812;
  });
  console.log(`  Level select visible: ${selVisible}`);

  // Check cap cards
  const mCapCount = await mPage.$$eval('.cap-card', cs => cs.length);
  console.log(`  SpineCap cards: ${mCapCount}`);

  // Test play
  await mPage.click('#playBtn');
  await mPage.waitForTimeout(1500);
  const mPhase = await mPage.$eval('#rPhase', e => e.textContent);
  console.log(`  Phase after animation: ${mPhase}`);

  await mPage.screenshot({ path: 'audit/screenshots/spinecap_mobile.png', fullPage: true });
  console.log('  Screenshot saved: spinecap_mobile.png');

  console.log(`\nConsole errors: ${errors.length ? errors.join('; ') : 'None'}`);

  await browser.close();
  console.log('\n=== Done ===');
})();
