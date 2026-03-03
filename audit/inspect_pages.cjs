const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  
  const PAGES = [
    'https://timelordraps.github.io/race-to-walk-again/docs/papers/executive_care_sci.html',
    'https://timelordraps.github.io/race-to-walk-again/docs/papers/haptic_exosuit.html',
    'https://timelordraps.github.io/race-to-walk-again/docs/papers/magnetoacoustic_headband.html',
    'https://timelordraps.github.io/race-to-walk-again/docs/papers/index.html',
    'https://timelordraps.github.io/race-to-walk-again/docs/nutrition.html',
  ];

  for (const url of PAGES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(500);

    const info = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      return {
        title: document.title,
        h1: h1 ? h1.textContent.trim().slice(0, 80) : '(no h1)',
        scrollHeight: document.documentElement.scrollHeight,
        viewportH: window.innerHeight,
        screensToScroll: (document.documentElement.scrollHeight / window.innerHeight).toFixed(1),
        wordCount: document.body.innerText.split(/\s+/).length,
        sections: Array.from(document.querySelectorAll('h2, h3')).length,
        bodyWidth: document.body.scrollWidth,
        hasOverflow: document.body.scrollWidth > document.documentElement.clientWidth,
      };
    });

    const slug = url.split('/').pop().replace('.html', '');
    console.log(`\n--- ${slug} ---`);
    console.log(`  Title: ${info.title}`);
    console.log(`  H1: ${info.h1}`);
    console.log(`  Page height: ${info.scrollHeight}px (${info.screensToScroll} screens)`);
    console.log(`  Words: ${info.wordCount}`);
    console.log(`  Sections (h2/h3): ${info.sections}`);
    console.log(`  Overflow: ${info.hasOverflow}`);

    await page.close();
  }

  // Also check the sim page closely
  const simPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await simPage.goto('https://timelordraps.github.io/race-to-walk-again/sim/', { waitUntil: 'networkidle', timeout: 30000 });
  await simPage.waitForTimeout(3000);

  // Check what the tissue rendering looks like - are there rendering artifacts?
  const simQuality = await simPage.evaluate(() => {
    const c = document.getElementById('simCanvas');
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;

    // Check if the rendering has clear tissue boundaries or is just noise
    // Sample a horizontal line through the center
    const centerRow = ctx.getImageData(0, Math.floor(h/2), w, 1).data;
    const transitions = [];
    let lastR = centerRow[0], lastG = centerRow[1], lastB = centerRow[2];
    for (let x = 1; x < w; x++) {
      const r = centerRow[x*4], g = centerRow[x*4+1], b = centerRow[x*4+2];
      const diff = Math.abs(r-lastR) + Math.abs(g-lastG) + Math.abs(b-lastB);
      if (diff > 30) {
        transitions.push({ x, from: [lastR,lastG,lastB], to: [r,g,b] });
      }
      lastR = r; lastG = g; lastB = b;
    }

    // Check for the distinctive tissue patterns
    const tissueColorsPresent = new Set();
    for (let x = 0; x < w; x += 5) {
      for (let y = 0; y < h; y += 5) {
        const px = ctx.getImageData(x, y, 1, 1).data;
        // Classify by dominant color
        if (px[0] > 180 && px[1] < 100 && px[2] < 100) tissueColorsPresent.add('muscle');
        if (px[0] > 200 && px[1] > 180 && px[2] > 140) tissueColorsPresent.add('skin');
        if (px[0] > 200 && px[1] > 200 && px[2] > 200) tissueColorsPresent.add('bone');
        if (px[0] < 100 && px[1] > 100 && px[2] > 160) tissueColorsPresent.add('csf');
        if (px[0] > 100 && px[1] > 160 && px[2] > 220) tissueColorsPresent.add('spinal_cord');
        if (px[0] > 200 && px[1] > 180 && px[2] < 180) tissueColorsPresent.add('fat');
      }
    }

    return {
      transitions: transitions.length,
      tissueTypes: Array.from(tissueColorsPresent),
      canvasSize: { w, h },
    };
  });
  console.log('\n--- Sim rendering quality ---');
  console.log('  Tissue transitions (center row):', simQuality.transitions);
  console.log('  Tissue types detected:', simQuality.tissueTypes.join(', '));
  console.log('  Canvas size:', simQuality.canvasSize);

  await browser.close();
})();
