import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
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

// Backlog item 038: each one in both themes, the page's own being light.
const THEMED_SECTIONS = [
  "section-small-controls",
  "section-compact-inputs",
  "section-list-navigation",
  "section-compact-error",
  "section-code-field",
  "section-field-pair",
  "section-visible-labels",
  "section-progress-empty",
  "section-toast-action",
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

for (const sectionId of THEMED_SECTIONS) {
  for (const theme of ["light", "dark"]) {
    test(`${sectionId} matches its ${theme} baseline screenshot`, async ({
      page,
    }) => {
      await page.evaluate((name) => {
        document.documentElement.setAttribute("data-theme", name);
      }, theme);
      const section = page.locator(`#${sectionId}`);
      await expect(section).toBeVisible();
      await expect(section).toHaveScreenshot(`${sectionId}-${theme}.png`);
    });
  }
}

test("a list row group header is a heading with the focus ring on its button", async ({
  page,
}) => {
  await page
    .locator("#list-navigation-demo wuik-list-row")
    .first()
    .locator("button")
    .focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#section-list-navigation")).toHaveScreenshot(
    "section-list-navigation-focus.png",
  );
});

for (const theme of ["light", "dark"]) {
  test(`a marked line, with and without the focus, matches its ${theme} baseline screenshot`, async ({
    page,
  }) => {
    await page.evaluate((name) => {
      document.documentElement.setAttribute("data-theme", name);
    }, theme);
    // On whole pixels: the sections above end between two, and the text scrolled inside the field is then drawn on
    // one or the other from one run to the next.
    await page.addStyleTag({
      content:
        "#section-code-marked { position: absolute; top: 0; left: 0; width: 640px; z-index: 1; background: var(--wuik-color-bg); }",
    });
    await expect(page.locator("#section-code-marked")).toHaveScreenshot(
      `section-code-marked-${theme}.png`,
    );
    await page.locator("#code-marked").evaluate((field) => field.focus());
    await expect(page.locator("#section-code-marked")).toHaveScreenshot(
      `section-code-marked-focus-${theme}.png`,
    );
  });
}

/** The section and 90 px under it, where a tooltip or a bubble is drawn. */
async function sectionWithRoomBelow(page: Page, id: string) {
  const box = await page.locator(`#${id}`).boundingBox();
  if (!box) {
    throw new Error(`#${id} has no box`);
  }
  return { x: box.x, y: box.y, width: box.width, height: box.height + 90 };
}

test("a row that is cut shows its whole text in a tooltip", async ({
  page,
}) => {
  await page.locator("#row-truncated").hover();
  await expect(page).toHaveScreenshot("section-list-navigation-truncated.png", {
    clip: await sectionWithRoomBelow(page, "section-list-navigation"),
  });
});

test("an invalid compact cell shows its message in a bubble while it has the focus", async ({
  page,
}) => {
  await page
    .locator("#section-compact-error wuik-text-input[error]")
    .first()
    .locator("input")
    .focus();
  await expect(page).toHaveScreenshot("section-compact-error-focus.png", {
    clip: await sectionWithRoomBelow(page, "section-compact-error"),
  });
});

test("a dialog with autofocus opens with the focus ring on its safe choice", async ({
  page,
}) => {
  await page.evaluate(() => {
    (
      document.querySelector("#dialog-autofocus") as HTMLElement & {
        showModal(): void;
      }
    ).showModal();
  });
  await expect(page.locator("#dialog-autofocus >> dialog")).toHaveScreenshot(
    "dialog-autofocus.png",
  );
});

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
