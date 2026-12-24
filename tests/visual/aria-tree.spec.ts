import { expect, test } from "@playwright/test";
import { waitForVisualReady } from "../../src/testing/visual-preset.ts";

/**
 * What a screen reader is given: the accessibility tree Chromium builds for
 * each part of the dev page (Playwright's `ariaSnapshot`: role, accessible
 * name, state), kept as a YAML file per part. A name that disappears, a role
 * that changes or a state that is no longer exposed shows up as a diff here,
 * which no screenshot and no jsdom test can see. The files are made in the
 * pinned container like the baselines (`--update-snapshots`), and read.
 */

const SECTIONS = [
  "section-app-shells",
  "section-toolbar",
  "section-tabs",
  "section-panels",
  "section-drop-zones",
  "section-radio-groups",
  "section-sliders",
  "section-color-pickers",
  "section-buttons",
  "section-shortcuts",
  "section-locale",
  "section-tabs-vertical",
  "section-text-inputs",
  "section-navigation",
  "section-feedback",
  "section-toggles",
  "section-selects",
  "section-drop-zone-states",
  "section-file-button",
  "section-help-hint-edge",
  "section-tabs-overflow",
  "section-tags",
  "section-app-shell-empty-sidebar",
  "section-hidden",
  "section-small-controls",
  "section-compact-inputs",
  "section-list-navigation",
  "section-compact-error",
  "section-progress-empty",
  "section-toast-action",
  "section-code-field",
  "section-field-pair",
  "section-visible-labels",
];

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await waitForVisualReady(page);
});

for (const sectionId of SECTIONS) {
  test(`${sectionId} has the accessibility tree its snapshot says`, async ({
    page,
  }) => {
    await expect(page.locator(`#${sectionId}`)).toMatchAriaSnapshot({
      name: `${sectionId}.aria.yml`,
    });
  });
}

for (const dialogId of ["dialog-h3", "dialog-autofocus", "dialog-tab"]) {
  test(`${dialogId} open has the accessibility tree its snapshot says`, async ({
    page,
  }) => {
    await page.evaluate((id) => {
      (
        document.querySelector(`#${id}`) as HTMLElement & { showModal(): void }
      ).showModal();
    }, dialogId);
    await expect(page.locator(`#${dialogId}`)).toMatchAriaSnapshot({
      name: `${dialogId}.aria.yml`,
    });
  });
}
