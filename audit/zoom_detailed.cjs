const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', e => console.log('PAGE ERROR:', e.message));
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('CONSOLE ERROR:', msg.text());
  });

  await page.goto('http://localhost:8766/sim/');
  await page.waitForTimeout(2000);

  // First check: is state accessible?
  const stateCheck = await page.evaluate(() => {
    // Try to find state in global scope
    if (typeof state !== 'undefined') return { found: 'global', hasTissueMap: !!state.tissueMap, hasArrays: !!state._arrays };
    if (window.state) return { found: 'window', hasTissueMap: !!window.state.tissueMap, hasArrays: !!window.state._arrays };
    return { found: 'none' };
  });
  console.log('State accessible:', JSON.stringify(stateCheck));

  // Click zoom and wait for animation
  await page.click('#zoomBtn');
  await page.waitForTimeout(3000);

  // Detailed region analysis of the canvas
  const regionAnalysis = await page.evaluate(() => {
    const c = document.getElementById('crossCanvas');
    if (!c) return 'no canvas';
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    
    function analyzeRegion(x, y, w, h, label) {
      const d = ctx.getImageData(x, y, w, h).data;
      let rSum = 0, gSum = 0, bSum = 0, count = w * h;
      let minR = 255, minG = 255, minB = 255;
      let maxR = 0, maxG = 0, maxB = 0;
      for (let i = 0; i < d.length; i += 4) {
        rSum += d[i]; gSum += d[i+1]; bSum += d[i+2];
        minR = Math.min(minR, d[i]); minG = Math.min(minG, d[i+1]); minB = Math.min(minB, d[i+2]);
        maxR = Math.max(maxR, d[i]); maxG = Math.max(maxG, d[i+1]); maxB = Math.max(maxB, d[i+2]);
      }
      return {
        label,
        avgRGB: [Math.round(rSum/count), Math.round(gSum/count), Math.round(bSum/count)],
        minRGB: [minR, minG, minB],
        maxRGB: [maxR, maxG, maxB]
      };
    }

    const results = [];
    // Top-left corner (should have text labels)
    results.push(analyzeRegion(0, 0, 100, 40, 'top-left (labels)'));
    // Center (should be cord/focal zone)
    results.push(analyzeRegion(W/2-50, H/2-50, 100, 100, 'center (cord)'));
    // Full left half
    results.push(analyzeRegion(0, 0, W/2, H, 'left half'));
    // Full right half
    results.push(analyzeRegion(W/2, 0, W/2, H, 'right half'));
    // Quadrants
    results.push(analyzeRegion(0, 0, W/2, H/2, 'Q1 top-left'));
    results.push(analyzeRegion(W/2, 0, W/2, H/2, 'Q2 top-right'));
    results.push(analyzeRegion(0, H/2, W/2, H/2, 'Q3 bottom-left'));
    results.push(analyzeRegion(W/2, H/2, W/2, H/2, 'Q4 bottom-right'));
    // Edge regions (should be CSF/outside cord)
    results.push(analyzeRegion(10, H/2-25, 50, 50, 'far-left edge'));
    results.push(analyzeRegion(W-60, H/2-25, 50, 50, 'far-right edge'));
    // Near center (cord boundary area)
    results.push(analyzeRegion(W/4, H/2-25, 50, 50, 'mid-left (near cord)'));
    
    // Check for visible text (looking for specific pixel patterns in top-left)
    const topRow = ctx.getImageData(0, 0, W, 30).data;
    let textPixels = 0;
    for (let i = 0; i < topRow.length; i += 4) {
      if (topRow[i] > 40 && topRow[i+1] > 150 && topRow[i+2] > 100) textPixels++;
    }
    results.push({ label: 'text-colored pixels in top 30px', count: textPixels });

    return { canvasSize: { W, H }, regions: results };
  });
  console.log('\nDETAILED REGION ANALYSIS:');
  console.log(JSON.stringify(regionAnalysis, null, 2));

  // Check if zoom state variables are set
  const zoomState2 = await page.evaluate(() => {
    if (typeof state === 'undefined') return { error: 'state not in scope' };
    return {
      zoomMode: state.zoomMode,
      waveTime: state.waveTime,
      waveSpeed: state.waveSpeed,
      simDone: state.simDone,
      hasTissueMap: !!state.tissueMap,
      hasArrays: !!state._arrays,
      hasFocal: !!state._focal,
      injuryLevel: state.injuryLevel,
      acFreq: state.acFreq,
      beatFreq: state.beatFreq,
      overlayAlpha: state.overlayAlpha,
      cord_lr: state.tissueMap ? 'exists' : 'null'
    };
  });
  console.log('\nZOOM STATE (from scope):');
  console.log(JSON.stringify(zoomState2, null, 2));

  // Check crossLabel text
  const crossLabel = await page.locator('#crossLabel').textContent();
  console.log('\nLabel text:', crossLabel);
  
  // Check zoom button state
  const btnClasses = await page.locator('#zoomBtn').getAttribute('class');
  console.log('Zoom button classes:', btnClasses);
  
  // Check wave control visibility
  const waveCtrlVisible = await page.locator('#waveCtrl').isVisible();
  console.log('Wave speed control visible:', waveCtrlVisible);

  // Save final cropped screenshot of just the canvas
  const box = await page.locator('#crossCanvas').boundingBox();
  if (box) {
    await page.screenshot({ 
      path: 'audit/screenshots/zoom_final.png',
      clip: { x: box.x, y: box.y, width: box.width, height: box.height }
    });
    console.log('\nSaved zoom_final.png');
  }

  await browser.close();
})();
