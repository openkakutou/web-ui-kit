import { expect, test } from "@playwright/test";
import { waitForVisualReady } from "../../src/testing/visual-preset.ts";

/**
 * Component-level baseline screenshots against `dev-preview/`
 * (`.vibe/decisions/015` — this repo's own first suite for the shared
 * approach in roadmap decision `024`). One default-theme baseline per
 * component group, not every attribute-variant/theme combination shown
 * on the page.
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
  "section-viewport",
  "section-viewport-3d",
  "section-shortcuts",
  "section-locale",
  // Append new sections last: inserting above shifts every baseline (decision 020).
  "section-tabs-vertical",
  "section-text-inputs",
  "section-navigation",
  "section-feedback",
  "section-toggles",
  "section-selects",
  // Backlog item 037, appended in the same order as on the page.
  "section-drop-zone-states",
  "section-file-button",
  "section-tabs-overflow",
  "section-tags",
  "section-app-shell-empty-sidebar",
  "section-hidden",
];

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await waitForVisualReady(page);
});

for (const sectionId of SECTIONS) {
  test(`${sectionId} matches its baseline screenshot`, async ({ page }) => {
    const section = page.locator(`#${sectionId}`);
    await expect(section).toBeVisible();
    await expect(section).toHaveScreenshot(`${sectionId}.png`);
  });
}

test("help hint near the left edge of the screen keeps its popover inside the viewport", async ({
  page,
}) => {
  await page.locator("#hint-edge-left").click();
  const section = await page.locator("#section-help-hint-edge").boundingBox();
  if (!section) {
    throw new Error("#section-help-hint-edge has no box");
  }
  // Clipped from the screen's own left edge (x = 0): the section starts 16px
  // in, and the popover must be seen with its gap to the edge.
  await expect(page).toHaveScreenshot("help-hint-edge.png", {
    clip: { x: 0, y: section.y, width: 420, height: section.height },
  });
});

test("dialog heading is drawn as a heading, level with the close button", async ({
  page,
}) => {
  await page.evaluate(() => {
    (
      document.querySelector("#dialog-h3") as HTMLElement & {
        showModal(): void;
      }
    ).showModal();
  });
  await expect(page.locator("#dialog-h3 >> dialog")).toHaveScreenshot(
    "dialog-heading.png",
  );
});
