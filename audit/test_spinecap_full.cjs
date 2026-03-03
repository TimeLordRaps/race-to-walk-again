const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({headless:true});
  const p = await b.newPage({viewport:{width:1280,height:800}});
  await p.goto('http://localhost:8765/sim/index.html',{waitUntil:'domcontentloaded'});
  await p.waitForTimeout(2000);

  // C5 multi-cap test
  await p.selectOption('#levelSelectD', 'C5');
  await p.waitForTimeout(1500);
  const capInfo = await p.$$eval('.cap-card', cards =>
    cards.map(c => ({
      name: c.querySelector('.cap-name')?.textContent,
      levels: c.querySelector('.cap-levels')?.textContent,
      active: c.classList.contains('active'),
    }))
  );
  console.log('C5 SpineCap configuration:');
  capInfo.forEach(c => console.log('  ' + (c.active?'[ACTIVE] ':'') + c.name + ': ' + c.levels));

  // T6 test
  await p.selectOption('#levelSelectD', 'T6');
  await p.waitForTimeout(1500);
  const t6Caps = await p.$$eval('.cap-card', cards =>
    cards.map(c => c.querySelector('.cap-name')?.textContent));
  console.log('T6 caps:', t6Caps.join(', '));

  // L2 test
  await p.selectOption('#levelSelectD', 'L2');
  await p.waitForTimeout(1500);
  const l2Caps = await p.$$eval('.cap-card', cards =>
    cards.map(c => c.querySelector('.cap-name')?.textContent));
  console.log('L2 caps:', l2Caps.join(', '));

  // Animation test with cap transitions
  await p.selectOption('#levelSelectD', 'T6');
  await p.waitForTimeout(500);
  await p.click('#playBtnD');
  for (let i = 0; i < 5; i++) {
    await p.waitForTimeout(600);
    const info = await p.evaluate(() => ({
      phase: document.getElementById('rPhase')?.textContent,
      activeCap: document.getElementById('rActiveCap')?.textContent,
      event: document.getElementById('rGaitEvent')?.textContent,
      muscles: document.getElementById('rMuscles')?.textContent,
    }));
    console.log('  Phase:', info.phase, '| Cap:', info.activeCap, '| Event:', info.event, '| Muscles:', info.muscles);
  }
  await p.click('#playBtnD');

  // C5 neural screenshot
  await p.selectOption('#levelSelectD', 'C5');
  await p.waitForTimeout(1000);
  await p.click('#viewTabs .view-tab[data-view="neural"]');
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'audit/screenshots/spinecap_c5_neural.png' });
  console.log('C5 neural screenshot saved');

  await b.close();
  console.log('Done');
})();
