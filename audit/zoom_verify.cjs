const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  
  // Listen for JS errors
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  
  await page.goto('http://localhost:8766/sim/');
  await page.waitForTimeout(2000);

  // Click zoom
  const zoomBtn = page.locator('#zoomBtn');
  await zoomBtn.click();
  await page.waitForTimeout(3000);

  // Analyze canvas pixels
  const pixelData = await page.evaluate(() => {
    const c = document.getElementById('crossCanvas');
    if (!c) return { error: 'no canvas' };
    const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let nonBlack = 0;
    let totalPixels = c.width * c.height;
    let colorBuckets = {};
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i+1], b = d[i+2];
      if (r > 5 || g > 5 || b > 5) {
        nonBlack++;
        const key = (Math.round(r/50)*50)+','+(Math.round(g/50)*50)+','+(Math.round(b/50)*50);
        colorBuckets[key] = (colorBuckets[key]||0)+1;
      }
    }
    const topColors = Object.entries(colorBuckets).sort((a,b) => b[1]-a[1]).slice(0,15);
    return { 
      width: c.width, height: c.height, 
      totalPixels, nonBlack, 
      pct: (nonBlack / totalPixels * 100).toFixed(1),
      topColors: topColors.map(([col,cnt]) => ({ rgb: col, count: cnt, pct: (cnt/totalPixels*100).toFixed(2) }))
    };
  });
  console.log('PIXEL ANALYSIS:');
  console.log(JSON.stringify(pixelData, null, 2));

  // Check state
  const zoomState = await page.evaluate(() => {
    if (!window.state) return { error: 'no state object' };
    return { 
      zoomMode: state.zoomMode,
      waveTime: state.waveTime,
      waveSpeed: state.waveSpeed,
      hasTissueMap: !!state.tissueMap,
      simDone: state.simDone,
      res: state.res,
      motorNeurons: state.motorNeurons ? state.motorNeurons.length : 0,
      cord_lr: state.cord_lr,
      cord_ap: state.cord_ap
    };
  });
  console.log('\nZOOM STATE:');
  console.log(JSON.stringify(zoomState, null, 2));

  // Check the label text
  const label = await page.locator('#crossLabel').textContent();
  console.log('\nCross label:', label);

  // Check for errors
  console.log('\nJS errors during session:', errors.length > 0 ? errors : 'none');

  await browser.close();
})();
