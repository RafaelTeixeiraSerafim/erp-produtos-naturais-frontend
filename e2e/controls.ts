import { expect, type Locator, type Page } from "playwright/test";

export async function selectSku(control: Locator, value: string) {
  await control.click();
  await control.page().locator(`[role="option"][data-value="${value}"]`).click();
}

export async function waitForRecovery(page: Page) {
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some(key => {
    if (!key.startsWith("vila:recovery:")) return false;
    try { return !!JSON.parse(localStorage.getItem(key) || "null")?.values; } catch { return false; }
  }))).toBe(true);
}
