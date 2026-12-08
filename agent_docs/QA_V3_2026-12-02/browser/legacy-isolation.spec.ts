import { test, expect } from '@playwright/test';

/**
 * Independent QA check (Kimi). Verifies V3 does NOT adopt legacy chat
 * conversations stored under the old chatStore keys, and that a legacy
 * session ID opened as a project child route lands on the honest
 * not-found state instead of an adopted conversation.
 *
 * Scope: local browser against the running production build on 3101.
 * No credentials and no live services are involved.
 */

const LEGACY_IDS = {
  legacyMap: 'legacy-session-architect-111',
  legacyLive: 'legacy-live-architect-222',
  legacyMock: 'legacy-mock-architect-333',
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((ids) => {
    localStorage.setItem('adk-session-map', JSON.stringify({ web_architect_agent: ids.legacyMap }));
    localStorage.setItem('adk-session-map-live', JSON.stringify({ web_architect_agent: ids.legacyLive }));
    localStorage.setItem('adk-session-map-mock', JSON.stringify({ web_architect_agent: ids.legacyMock }));
  }, LEGACY_IDS);
});

test('V3 does not adopt legacy chat conversations or auto-create projects from them', async ({ page }) => {
  await page.goto('/demo/workbench');
  // Empty library with no project cards
  await expect(page.locator('.wb-project-card')).toHaveCount(0);
  await expect(page.locator('.wb-demo-start')).toBeVisible();

  // The legacy keys must remain byte-identical
  const stored = await page.evaluate(() => ({
    legacy: localStorage.getItem('adk-session-map'),
    live: localStorage.getItem('adk-session-map-live'),
    mock: localStorage.getItem('adk-session-map-mock'),
    v3: localStorage.getItem('stark-workbench-v1:demo:offline-demo'),
  }));
  expect(stored.legacy).toBe(JSON.stringify({ web_architect_agent: LEGACY_IDS.legacyMap }));
  expect(stored.live).toBe(JSON.stringify({ web_architect_agent: LEGACY_IDS.legacyLive }));
  expect(stored.mock).toBe(JSON.stringify({ web_architect_agent: LEGACY_IDS.legacyMock }));
  expect(stored.v3).toBeNull();

  // Create nothing: the store must not adopt any legacy ID as a session.
  await page.evaluate((ids) => {
    const v3raw = localStorage.getItem('stark-workbench-v1:demo:offline-demo');
    for (const id of Object.values(ids)) {
      if (v3raw && v3raw.includes(id as string)) throw new Error(`V3 adopted legacy id ${id}`);
    }
  }, LEGACY_IDS);
});

test('a legacy session ID as a project child route stays an honest not-found', async ({ page }) => {
  await page.goto(`/demo/workbench/${LEGACY_IDS.legacyMap}`);
  await expect(page.locator('.wb-state')).toBeVisible();
  await expect(page.getByText('This project isn’t on this device.')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});
