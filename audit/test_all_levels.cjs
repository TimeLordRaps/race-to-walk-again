const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  // Collect console errors
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  await page.goto('http://localhost:8766/sim/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  // Get all available levels from dropdown (use desktop selector)
  const levels = await page.$$eval('#levelSelectD option', opts => opts.map(o => o.value));
  console.log('Available levels:', levels.join(', '));

  const results = [];
  for (const level of levels) {
    // Select level using desktop dropdown
    await page.selectOption('#levelSelectD', level);
    await page.waitForTimeout(300);

    // Get cap cards
    const caps = await page.$$eval('.cap-card', cards => cards.map(c => ({
      name: c.querySelector('.cap-name')?.textContent || '?',
      levels: c.querySelector('.cap-levels')?.textContent || '?',
    })));

    const capSummary = caps.map(c => `${c.name}(${c.levels})`).join(', ');
    results.push({ level, capCount: caps.length, caps: capSummary });
    console.log(`${level}: ${caps.length} caps → ${capSummary}`);
  }

  // Verify specific expectations
  console.log('\n=== VALIDATION ===');

  // C1-C4 should have Breathing Cap
  ['C1','C2','C3','C4'].forEach(lv => {
    const r = results.find(x => x.level === lv);
    if (!r) { console.log(`FAIL: ${lv} not in dropdown`); return; }
    if (r.caps.includes('Breathing Cap')) {
      console.log(`PASS: ${lv} has Breathing Cap (${r.capCount} total)`);
    } else {
      console.log(`FAIL: ${lv} missing Breathing Cap`);
    }
  });

  // C1-C4 should have Shoulder Cap
  ['C1','C2','C3','C4'].forEach(lv => {
    const r = results.find(x => x.level === lv);
    if (!r) return;
    if (r.caps.includes('Shoulder Cap')) {
      console.log(`PASS: ${lv} has Shoulder Cap`);
    } else {
      console.log(`FAIL: ${lv} missing Shoulder Cap`);
    }
  });

  // C5-C7 should NOT have Breathing Cap
  ['C5','C6','C7'].forEach(lv => {
    const r = results.find(x => x.level === lv);
    if (!r) return;
    if (!r.caps.includes('Breathing Cap')) {
      console.log(`PASS: ${lv} correctly has no Breathing Cap (${r.capCount} caps)`);
    } else {
      console.log(`FAIL: ${lv} unexpectedly has Breathing Cap`);
    }
  });

  // T levels should have Core Cap but no Arm Cap
  ['T1','T4','T6'].forEach(lv => {
    const r = results.find(x => x.level === lv);
    if (!r) return;
    const hasCore = r.caps.includes('Core Cap');
    const hasArm = r.caps.includes('Arm Cap');
    console.log(`${hasCore && !hasArm ? 'PASS' : 'FAIL'}: ${lv} Core=${hasCore} Arm=${hasArm} (${r.capCount} caps)`);
  });

  // L levels should have Hip+Ankle only
  ['L1','L2','L4'].forEach(lv => {
    const r = results.find(x => x.level === lv);
    if (!r) return;
    const hasHip = r.caps.includes('Hip Cap');
    const hasAnkle = r.caps.includes('Ankle Cap');
    const noCore = !r.caps.includes('Core Cap');
    console.log(`${hasHip && hasAnkle && noCore ? 'PASS' : 'FAIL'}: ${lv} Hip=${hasHip} Ankle=${hasAnkle} Core=${!noCore} (${r.capCount} caps)`);
  });

  // L5 should have only Ankle Cap (no Hip — it's below L4)
  const l5 = results.find(x => x.level === 'L5');
  if (l5) {
    const hasAnkle = l5.caps.includes('Ankle Cap');
    const noHip = !l5.caps.includes('Hip Cap');
    console.log(`${hasAnkle && noHip ? 'PASS' : 'INFO'}: L5 Ankle=${hasAnkle} Hip=${!noHip} (${l5.capCount} caps)`);
  }

  // S1 should have no caps (below all targets)
  const s1 = results.find(x => x.level === 'S1');
  if (s1) {
    console.log(`INFO: S1 has ${s1.capCount} caps → ${s1.caps}`);
  }

  // Check for console errors
  if (errors.length > 0) {
    console.log(`\nERRORS (${errors.length}):`);
    errors.forEach(e => console.log('  ' + e));
  } else {
    console.log('\nNo console errors');
  }

  // Take screenshot of C4
  await page.selectOption('#levelSelectD', 'C4');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'audit/screenshots/spinecap_c4.png', fullPage: false });
  console.log('\nScreenshot saved: audit/screenshots/spinecap_c4.png');

  // Take screenshot of C1
  await page.selectOption('#levelSelectD', 'C1');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'audit/screenshots/spinecap_c1.png', fullPage: false });
  console.log('Screenshot saved: audit/screenshots/spinecap_c1.png');

  await browser.close();
})();
