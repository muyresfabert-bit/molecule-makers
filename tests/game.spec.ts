import { expect, test, type Page } from '@playwright/test';

async function drag(page: Page, touch: boolean, progress = 1, fromId = 'piece-anchor', toId = 'pocket-anchor') {
  await expect(page.locator('canvas')).toBeVisible();
  await expect.poll(async () => {
    const piece = (await page.getByTestId(fromId).boundingBox())!;
    const home = (await page.getByTestId('home-anchor').boundingBox())!;
    return Math.hypot(piece.x - home.x, piece.y - home.y);
  }).toBeLessThan(2);
  const [piece, pocket] = await Promise.all([
    page.getByTestId(fromId).boundingBox(),
    page.getByTestId(toId).boundingBox(),
  ]);
  if (!piece || !pocket) throw new Error('Both projected anchors must be in the scene');
  const from = { x: piece.x + piece.width / 2, y: piece.y + piece.height / 2 };
  const target = { x: pocket.x + pocket.width / 2, y: pocket.y + pocket.height / 2 };
  const point = (t: number) => ({
    x: from.x + (target.x - from.x) * t * progress,
    y: from.y + (target.y - from.y) * t * progress,
  });
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(i / 8)] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    const to = point(1);
    await page.mouse.move(to.x, to.y, { steps: 12 });
    await page.mouse.up();
  }
}

async function expectGameArt(page: Page) {
  if (process.env.PLAYWRIGHT_REQUIRE_GLBS === '1') {
    const scene = page.locator('canvas');
    await expect(scene).toHaveAttribute('data-lobe-mesh', 'glb');
    await expect(scene).toHaveAttribute('data-cup-mesh', 'glb');
    await expect(scene).toHaveAttribute('data-lumi-mesh', 'glb');
  }
}

test('a visible demonstration leads to a magnetic fit off the exact pocket center', async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  expect((await page.goto('./'))?.ok()).toBeTruthy();
  await expect(page.getByRole('heading', { name: 'Spark Garden' })).toBeVisible();
  await expectGameArt(page);
  await expect(page.getByTestId('drag-demo')).toBeVisible();
  await drag(page, isMobile, .48);
  await expect(page.getByRole('status')).toContainText('closer');
  await expect(page.getByRole('heading', { name: 'Lumi lights up!' })).toHaveCount(0);
  await drag(page, isMobile, .82);
  await expect(page.getByRole('heading', { name: 'Lumi lights up!' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Spark 1 of 3');
  await expect(page.getByTestId('drag-demo')).toBeHidden();
  expect(errors).toEqual([]);
});

test('turns and shape choices remain necessary; all three rewards and replay work', async ({ page, isMobile }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Spark Garden' })).toBeVisible();
  const press = async (name: string) => {
    const button = page.getByRole('button', { name, exact: true });
    await (isMobile ? button.tap() : button.click());
  };
  await drag(page, isMobile);
  await press('Next stop');
  await expect(page.getByRole('heading', { name: 'Bubble Passage' })).toBeVisible();
  await expectGameArt(page);
  await drag(page, isMobile, .84);
  await expect(page.getByRole('status')).toContainText('other way');
  await drag(page, isMobile);
  await expect(page.getByRole('status')).toContainText('Flip');
  await drag(page, isMobile);
  await expect(page.getByRole('button', { name: 'Flip', exact: true })).toHaveClass(/hint/);
  await press('Flip');
  await drag(page, isMobile, .84);
  await expect(page.getByRole('heading', { name: 'The gate is open!' })).toBeVisible();
  await press('Next stop');
  await expect(page.getByRole('heading', { name: 'Signal Reef' })).toBeVisible();
  await expectGameArt(page);
  await drag(page, isMobile);
  await expect(page.getByRole('status')).toContainText('different shape');
  await press('Orbit Sprout');
  await drag(page, isMobile);
  await expect(page.getByRole('status')).toContainText('other way');
  await press('Flip');
  await drag(page, isMobile);
  await expect(page.getByRole('heading', { name: 'Message sent!' })).toBeVisible();
  await press('Finish adventure');
  await expect(page.getByRole('heading', { name: 'Lumi’s world is glowing!' })).toBeVisible();
  await press('Play again');
  await expect(page.getByRole('heading', { name: 'Spark Garden' })).toBeVisible();
  await expect(page.getByTestId('drag-demo')).toBeVisible();
});

test('both play modes and the complete puzzle surface fit one screen', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Spark Garden' })).toBeVisible();
  const together = page.getByRole('button', { name: 'Play together' });
  await expect(together).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('grownup-clue')).toBeHidden();
  await (isMobile ? together.tap() : together.click());
  await expect(page.getByTestId('grownup-clue')).toContainText('Grown-up clue');
  await expect(page.getByTestId('grownup-clue')).toContainText('big bump');
  expect(await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    viewport: innerHeight,
    overflow: document.documentElement.scrollWidth > innerWidth,
  }))).toEqual({ height: page.viewportSize()!.height, viewport: page.viewportSize()!.height, overflow: false });
  await drag(page, isMobile);
  await expect(page.getByTestId('grownup-clue')).toContainText('Ask together');
  await expect(page.getByTestId('grownup-clue')).toContainText('What else fits');
  await expect(together).toHaveAttribute('aria-pressed', 'true');
  await (isMobile ? together.tap() : together.click());
  await expect(together).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('grownup-clue')).toBeHidden();
  await page.getByRole('button', { name: 'About this world' }).click();
  await expect(page.getByRole('dialog')).toContainText('simplified model');
  await page.getByRole('button', { name: 'Back to Lumi' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('keyboard placement moves the 3D piece before dropping', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'Desktop keyboard scenario');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const scene = page.locator('canvas');
  await scene.focus();
  await scene.press('Enter');
  await expect(page.getByRole('status')).toContainText('closer');
  const piece = (await page.getByTestId('piece-anchor').boundingBox())!;
  const pocket = (await page.getByTestId('pocket-anchor').boundingBox())!;
  for (const [key, delta] of [['ArrowRight', pocket.x - piece.x], ['ArrowUp', piece.y - pocket.y]] as const) {
    expect(delta).toBeGreaterThan(0);
    const anchor = page.getByTestId('piece-anchor');
    const horizontal = key === 'ArrowRight';
    for (let i = 0; i < 25; i++) {
      const current = (await anchor.boundingBox())!;
      const remaining = horizontal ? pocket.x - current.x : current.y - pocket.y;
      if (remaining < 12) break;
      await scene.press(key);
    }
  }
  await scene.press('Enter');
  await expect(page.getByRole('heading', { name: 'Lumi lights up!' })).toBeVisible();
});
