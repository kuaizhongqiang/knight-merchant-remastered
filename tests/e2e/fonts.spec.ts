import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('自托管 Noto Sans/Serif SC 字体加载并对页面文本生效', async ({ page }) => {
  const capture = await gotoApp(page);

  const result = await page.evaluate(async () => {
    await document.fonts.ready;
    const probes = [
      { family: 'Noto Sans SC', sample: '搬运工建筑工地仓库食物' },
      { family: 'Noto Serif SC', sample: '骑士与商人复刻版' },
    ];
    const probesResult = probes.map(({ family, sample }) => {
      const loaded = [...document.fonts].some(
        (face) => face.family.replace(/["']/g, '') === family && face.status === 'loaded',
      );
      return {
        family,
        loaded,
        check: document.fonts.check(`16px "${family}"`, sample),
      };
    });
    const bodyFamily = getComputedStyle(document.body).fontFamily;
    const title = document.querySelector('h1');
    const titleFamily = title === null ? '' : getComputedStyle(title).fontFamily;
    const titleRect = title?.getBoundingClientRect();
    return {
      probes: probesResult,
      bodyFamily,
      titleFamily,
      titleReadable: titleRect !== undefined && titleRect.width > 0 && titleRect.height > 0,
    };
  });

  for (const probe of result.probes) {
    expect(probe.loaded, `${probe.family} loaded`).toBe(true);
    expect(probe.check, `${probe.family} check`).toBe(true);
  }
  expect(result.bodyFamily).toContain('Noto Sans SC');
  expect(result.titleFamily).toContain('Noto Serif SC');
  expect(result.titleReadable).toBe(true);
  expect(capture.errors).toEqual([]);
});
