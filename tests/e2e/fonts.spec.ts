import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('自托管 Noto Sans/Serif SC 字体加载并实际渲染中英文与数字（不回退系统字体）', async ({
  page,
}) => {
  const capture = await gotoApp(page);

  const result = await page.evaluate(async () => {
    const probes = [
      {
        id: 'font-probe-sans',
        family: 'Noto Sans SC',
        sample: '搬运工建筑工地仓库食物 120 +5 规划 > 施工中 > 完工 ABCabc0123',
      },
      {
        id: 'font-probe-serif',
        family: 'Noto Serif SC',
        sample: '骑士与商人复刻版 120 +5 ABCabc0123',
      },
    ];
    await Promise.all(
      probes.map(({ family, sample }) => document.fonts.load(`24px "${family}"`, sample)),
    );
    await document.fonts.ready;
    for (const probe of probes) {
      const element = document.createElement('div');
      element.id = probe.id;
      element.textContent = probe.sample;
      element.style.position = 'fixed';
      element.style.left = '0';
      element.style.top = '0';
      element.style.fontFamily = `"${probe.family}"`;
      element.style.fontSize = '24px';
      element.style.color = '#000';
      element.style.background = '#fff';
      document.body.appendChild(element);
    }
    const probesResult = probes.map(({ id, family, sample }) => {
      const loaded = [...document.fonts].some(
        (face) => face.family.replace(/["']/g, '') === family && face.status === 'loaded',
      );
      return {
        id,
        family,
        sample,
        loaded,
        check: document.fonts.check(`24px "${family}"`, sample),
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

  const client = await page.context().newCDPSession(page);
  await client.send('DOM.enable');
  await client.send('CSS.enable');
  const documentNode = await client.send('DOM.getDocument');
  for (const probe of result.probes) {
    expect(probe.loaded, `${probe.family} loaded`).toBe(true);
    expect(probe.check, `${probe.family} check`).toBe(true);
    const node = await client.send('DOM.querySelector', {
      nodeId: documentNode.root.nodeId,
      selector: `#${probe.id}`,
    });
    expect(node.nodeId, `${probe.family} probe node`).toBeGreaterThan(0);
    const platformFonts = await client.send('CSS.getPlatformFontsForNode', {
      nodeId: node.nodeId,
    });
    expect(platformFonts.fonts.length, `${probe.family} rendered fonts`).toBeGreaterThan(0);
    expect(platformFonts.fonts.some((font) => font.glyphCount > 0)).toBe(true);
    expect(
      platformFonts.fonts.every((font) => font.familyName.includes(probe.family)),
      `${probe.family} actual fonts: ${platformFonts.fonts
        .map((font) => `${font.familyName}(${font.glyphCount})`)
        .join(', ')}`,
    ).toBe(true);
  }
  expect(result.bodyFamily).toContain('Noto Sans SC');
  expect(result.titleFamily).toContain('Noto Serif SC');
  expect(result.titleReadable).toBe(true);
  expect(capture.errors).toEqual([]);
});
