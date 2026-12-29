import type { Page } from '@playwright/test';

export interface ConsoleCapture {
  readonly errors: string[];
}

/** 收集页面脚本错误与 console.error，用于功能与渲染冒烟断言。 */
export function captureConsoleErrors(page: Page): ConsoleCapture {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });
  return { errors };
}

export async function gotoApp(page: Page): Promise<ConsoleCapture> {
  const capture = captureConsoleErrors(page);
  const response = await page.goto('/');
  if (response === null || response.status() >= 400) {
    throw new Error(`页面加载失败：${response?.status() ?? '无响应'}`);
  }
  return capture;
}
