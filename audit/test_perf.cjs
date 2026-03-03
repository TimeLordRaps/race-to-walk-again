const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto('http://localhost:8766/sim/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Measure frame times during animation
  const frameData = await page.evaluate(() => {
    return new Promise(resolve => {
      // Start playing
      document.getElementById('playBtnD')?.click();

      const frameTimes = [];
      let last = performance.now();
      let count = 0;
      
      function measureFrame() {
        const now = performance.now();
        frameTimes.push(now - last);
        last = now;
        count++;
        if (count < 120) {
          requestAnimationFrame(measureFrame);
        } else {
          // Stop playing
          document.getElementById('playBtnD')?.click();
          
          // Analyze
          const avg = frameTimes.reduce((a,b) => a+b, 0) / frameTimes.length;
          const sorted = [...frameTimes].sort((a,b) => a-b);
          const p50 = sorted[Math.floor(sorted.length * 0.5)];
          const p95 = sorted[Math.floor(sorted.length * 0.95)];
          const p99 = sorted[Math.floor(sorted.length * 0.99)];
          const jank = frameTimes.filter(t => t > 33.33).length; // >30fps threshold
          const heavyJank = frameTimes.filter(t => t > 50).length; // >20fps threshold
          
          resolve({
            frames: frameTimes.length,
            avg: avg.toFixed(2),
            p50: p50.toFixed(2),
            p95: p95.toFixed(2),
            p99: p99.toFixed(2),
            jank,
            heavyJank,
            fps: (1000 / avg).toFixed(1)
          });
        }
      }
      requestAnimationFrame(measureFrame);
    });
  });

  console.log('=== ANIMATION PERFORMANCE (120 frames) ===');
  console.log(`Average frame time: ${frameData.avg}ms (${frameData.fps} FPS)`);
  console.log(`P50: ${frameData.p50}ms | P95: ${frameData.p95}ms | P99: ${frameData.p99}ms`);
  console.log(`Jank frames (>33ms): ${frameData.jank}/${frameData.frames}`);
  console.log(`Heavy jank (>50ms): ${frameData.heavyJank}/${frameData.frames}`);

  if (errors.length > 0) {
    console.log(`\nErrors: ${errors.join(', ')}`);
  }

  await browser.close();
})();
