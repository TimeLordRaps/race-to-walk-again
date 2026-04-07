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

  await browser.close();
})();
