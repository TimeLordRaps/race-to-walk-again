// @ts-check
import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath, URL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_URL = new URL(
  'file:///' + path.resolve(__dirname, '..', 'docs', 'index.html').replace(/\\/g, '/')
).href;

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Navigate to the quiz page */
async function open(page) {
  await page.goto(INDEX_URL);
  await page.waitForSelector('#entry');
}

/** Click the Quads or Paras entry card */
async function clickEntry(page, type) {
  await page.click(`.entry-card.${type}`);
}

/** Select sex (male | female) */
async function pickSex(page, sex) {
  const label = sex === 'male' ? 'Male' : 'Female';
  await page.click(`#step-sex .option-btn:has-text("${label}")`);
}

/** Select tier (A | B | C) */
async function pickTier(page, tier) {
  const labels = { A: 'Less than 5 years', B: '5 to 20 years', C: 'More than 20 years' };
  await page.click(`#step-ysi .option-btn:has-text("${labels[tier]}")`);
}

/** Run the full quiz: entry -> sex -> tier, returns protocol output locator */
async function runFullQuiz(page, injury, sex, tier) {
  await open(page);
  await clickEntry(page, injury === 'quadriplegia' ? 'quad' : 'para');
  await pickSex(page, sex);
  await pickTier(page, tier);
  await expect(page.locator('#protocol-output')).toHaveClass(/active/);
  return page.locator('#protocol-output');
}


// ══════════════════════════════════════════════════════════════════════════════
// TESTS
// ══════════════════════════════════════════════════════════════════════════════

test.describe('Page load', () => {
  test('renders entry cards', async ({ page }) => {
    await open(page);
    await expect(page.locator('.entry-card.quad')).toBeVisible();
    await expect(page.locator('.entry-card.para')).toBeVisible();
    await expect(page.locator('.entry-card.quad h2')).toHaveText('Quads');
    await expect(page.locator('.entry-card.para h2')).toHaveText('Paras');
  });

  test('quiz and output are hidden initially', async ({ page }) => {
    await open(page);
    await expect(page.locator('#quiz')).not.toHaveClass(/active/);
    await expect(page.locator('#protocol-output')).not.toHaveClass(/active/);
  });

  test('disclaimer is visible', async ({ page }) => {
    await open(page);
    await expect(page.locator('.disclaimer')).toBeVisible();
    await expect(page.locator('.disclaimer')).toContainText('Not medical advice');
  });

  test('protocols.js loaded — 12 protocols available', async ({ page }) => {
    await open(page);
    const count = await page.evaluate(() => window.SCI_PROTOCOLS.length);
    expect(count).toBe(12);
  });
});


test.describe('Quiz navigation', () => {
  test('clicking Quads shows sex step', async ({ page }) => {
    await open(page);
    await clickEntry(page, 'quad');
    await expect(page.locator('#entry')).toBeHidden();
    await expect(page.locator('#step-sex')).toHaveClass(/active/);
    await expect(page.locator('#step-sex')).toContainText('Step 1 of 2');
  });

  test('clicking Paras shows sex step', async ({ page }) => {
    await open(page);
    await clickEntry(page, 'para');
    await expect(page.locator('#step-sex')).toHaveClass(/active/);
  });

  test('selecting sex shows tier step', async ({ page }) => {
    await open(page);
    await clickEntry(page, 'quad');
    await pickSex(page, 'male');
    await expect(page.locator('#step-ysi')).toHaveClass(/active/);
    await expect(page.locator('#step-sex')).not.toHaveClass(/active/);
    await expect(page.locator('#step-ysi')).toContainText('Step 2 of 2');
  });

  test('back button from sex returns to entry', async ({ page }) => {
    await open(page);
    await clickEntry(page, 'quad');
    await page.click('#step-sex .back-btn');
    await expect(page.locator('#entry')).toBeVisible();
    await expect(page.locator('#quiz')).not.toHaveClass(/active/);
  });

  test('back button from tier returns to sex', async ({ page }) => {
    await open(page);
    await clickEntry(page, 'para');
    await pickSex(page, 'female');
    await page.click('#step-ysi .back-btn');
    await expect(page.locator('#step-sex')).toHaveClass(/active/);
    await expect(page.locator('#step-ysi')).not.toHaveClass(/active/);
  });
});


test.describe('Protocol generation — all 12 protocols', () => {
  const combos = [
    { injury: 'quadriplegia', sex: 'male',   tier: 'A', id: 'MQ-A', nameFragment: 'Male Quadriplegia' },
    { injury: 'quadriplegia', sex: 'male',   tier: 'B', id: 'MQ-B', nameFragment: 'Male Quadriplegia' },
    { injury: 'quadriplegia', sex: 'male',   tier: 'C', id: 'MQ-C', nameFragment: 'Male Quadriplegia' },
    { injury: 'quadriplegia', sex: 'female', tier: 'A', id: 'FQ-A', nameFragment: 'Female Quadriplegia' },
    { injury: 'quadriplegia', sex: 'female', tier: 'B', id: 'FQ-B', nameFragment: 'Female Quadriplegia' },
    { injury: 'quadriplegia', sex: 'female', tier: 'C', id: 'FQ-C', nameFragment: 'Female Quadriplegia' },
    { injury: 'paraplegia',   sex: 'male',   tier: 'A', id: 'MP-A', nameFragment: 'Male Paraplegia' },
    { injury: 'paraplegia',   sex: 'male',   tier: 'B', id: 'MP-B', nameFragment: 'Male Paraplegia' },
    { injury: 'paraplegia',   sex: 'male',   tier: 'C', id: 'MP-C', nameFragment: 'Male Paraplegia' },
    { injury: 'paraplegia',   sex: 'female', tier: 'A', id: 'FP-A', nameFragment: 'Female Paraplegia' },
    { injury: 'paraplegia',   sex: 'female', tier: 'B', id: 'FP-B', nameFragment: 'Female Paraplegia' },
    { injury: 'paraplegia',   sex: 'female', tier: 'C', id: 'FP-C', nameFragment: 'Female Paraplegia' },
  ];

  for (const c of combos) {
    test(`${c.id} — ${c.injury} / ${c.sex} / tier ${c.tier}`, async ({ page }) => {
      const output = await runFullQuiz(page, c.injury, c.sex, c.tier);

      // Correct protocol ID shown
      await expect(output.locator('.proto-id')).toHaveText(c.id);

      // Protocol name contains expected fragment
      await expect(output.locator('.proto-header h2')).toContainText(c.nameFragment);

      // Key sections exist
      await expect(output.locator('.med-category-list').first()).toBeVisible();
      await expect(output.locator('.device-grid')).toBeVisible();
      await expect(output.locator('.schedule-grid')).toBeVisible();
      await expect(output.locator('.contra-list')).toBeVisible();
      await expect(output.locator('.doctor-questions')).toBeVisible();
    });
  }
});


test.describe('Protocol content verification', () => {
  test('MQ-A has correct population and score', async ({ page }) => {
    const output = await runFullQuiz(page, 'quadriplegia', 'male', 'A');
    const meta = await output.locator('.proto-meta').textContent();
    expect(meta).toContain('23,300');
    expect(meta).toContain('7.7%');
    expect(meta).toContain('6.8');
  });

  test('FP-A has highest expected score (8)', async ({ page }) => {
    const output = await runFullQuiz(page, 'paraplegia', 'female', 'A');
    const meta = await output.locator('.proto-meta').textContent();
    expect(meta).toMatch(/8(\.0)?\/10/);
  });

  test('medication categories render without specific drug names', async ({ page }) => {
    const output = await runFullQuiz(page, 'quadriplegia', 'male', 'A');
    const categories = await output.locator('.med-category-list li').allTextContents();
    expect(categories.length).toBeGreaterThan(0);
    expect(categories).toContain('Spasticity Management');
    expect(categories).toContain('Pain Management');
    // No specific drug names should appear in the category list
    const allText = categories.join(' ');
    expect(allText).not.toContain('Baclofen');
    expect(allText).not.toContain('Gabapentin');
  });

  test('device config renders all four slots', async ({ page }) => {
    const output = await runFullQuiz(page, 'paraplegia', 'male', 'B');
    const devices = await output.locator('.device-item').count();
    expect(devices).toBe(4);
  });

  test('schedule has daily, weekly, monthly', async ({ page }) => {
    const output = await runFullQuiz(page, 'quadriplegia', 'female', 'C');
    const labels = await output.locator('.sched-label').allTextContents();
    expect(labels.map(l => l.toLowerCase())).toEqual(
      expect.arrayContaining(['daily', 'weekly', 'monthly'])
    );
  });
});


test.describe('Doctor questions — injury-specific', () => {
  test('quad protocol shows cervical-specific questions', async ({ page }) => {
    const output = await runFullQuiz(page, 'quadriplegia', 'male', 'B');
    const dq = await output.locator('.doctor-questions').textContent();
    expect(dq).toContain('mobile arm support');
    expect(dq).toContain('FVC');
    expect(dq).toContain('autonomic dysreflexia');
  });

  test('para protocol shows paraplegia-specific questions', async ({ page }) => {
    const output = await runFullQuiz(page, 'paraplegia', 'female', 'A');
    const dq = await output.locator('.doctor-questions').textContent();
    expect(dq).toContain('shoulders');
    expect(dq).toContain('standing frame');
    expect(dq).toContain('lumbosacral');
  });

  test('long-term tier shows >20 year questions', async ({ page }) => {
    const output = await runFullQuiz(page, 'quadriplegia', 'male', 'C');
    const dq = await output.locator('.doctor-questions').textContent();
    expect(dq).toContain('cardiovascular');
    expect(dq).toContain('pharmacy reconciliation');
    expect(dq).toContain('Sleep quality');
  });

  test('all protocols have neurostimulation questions', async ({ page }) => {
    const output = await runFullQuiz(page, 'paraplegia', 'male', 'A');
    const dq = await output.locator('.doctor-questions').textContent();
    expect(dq).toContain('transcutaneous spinal cord stimulation');
    expect(dq).toContain('motor evoked potentials');
    expect(dq).toContain('FES');
  });
});


test.describe('Restart / navigation reset', () => {
  test('restart returns to entry screen', async ({ page }) => {
    await runFullQuiz(page, 'quadriplegia', 'male', 'A');
    await page.click('.restart-btn');
    await expect(page.locator('#entry')).toBeVisible();
    await expect(page.locator('#protocol-output')).not.toHaveClass(/active/);
  });

  test('can run a second quiz after restart', async ({ page }) => {
    await runFullQuiz(page, 'quadriplegia', 'male', 'A');
    await page.click('.restart-btn');

    // Run different combo
    const output = await runFullQuiz(page, 'paraplegia', 'female', 'C');
    await expect(output.locator('.proto-id')).toHaveText('FP-C');
  });
});


test.describe('Print button', () => {
  test('print button exists in output', async ({ page }) => {
    await runFullQuiz(page, 'quadriplegia', 'male', 'A');
    await expect(page.locator('.print-btn')).toBeVisible();
    await expect(page.locator('.print-btn')).toHaveText('Print / Save as PDF');
  });
});


test.describe('No external requests', () => {
  test('page makes no network requests to external URLs', async ({ page }) => {
    const externalRequests = [];
    page.on('request', req => {
      const url = req.url();
      if (!url.startsWith('file://') && !url.startsWith('data:')) {
        externalRequests.push(url);
      }
    });
    await runFullQuiz(page, 'quadriplegia', 'male', 'A');
    expect(externalRequests).toEqual([]);
  });
});
