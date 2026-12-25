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

for (const theme of ["light", "dark"]) {
  test(`a line marked far down, with its number beside it, matches its ${theme} baseline screenshot`, async ({
    page,
  }) => {
    await page.evaluate((name) => {
      document.documentElement.setAttribute("data-theme", name);
    }, theme);
    await page.addStyleTag({
      content:
        "#section-code-marked-far { position: absolute; top: 0; left: 0; width: 640px; z-index: 1; background: var(--wuik-color-bg); }",
    });
    await expect(page.locator("#section-code-marked-far")).toHaveScreenshot(
      `section-code-marked-far-${theme}.png`,
    );
  });
}

/**
 * The row of a number in the gutter, the row of the same line in the coloured
 * text and the band of the mark start on the same pixel, whatever the line,
 * the zoom and the density (backlog item 046: the gutter used to drift from
 * the text by a row, a few hundred lines down).
 */
for (const scale of [1, 1.25, 2]) {
  test.describe(`at a device pixel ratio of ${scale}`, () => {
    test.use({ deviceScaleFactor: scale });

    test("the gutter, the text and the mark stay on the same rows down a long text", async ({
      page,
    }) => {
      const rows = await page
        .locator("#code-marked-far")
        .evaluate(async (field) => {
          const root = (field as HTMLElement).shadowRoot as ShadowRoot;
          const cells = [
            ...root.querySelectorAll(".gutter div"),
          ] as HTMLElement[];
          const layer = root.querySelector(".layer") as HTMLElement;
          const textarea = root.querySelector(
            "textarea",
          ) as HTMLTextAreaElement;
          const measured: { row: number; gutter: number; text: number }[] = [];
          for (const row of [0, 100, 250, 399]) {
            textarea.scrollTop = Math.max(0, (row - 3) * 20);
            textarea.dispatchEvent(new Event("scroll"));
            await new Promise((resolve) => requestAnimationFrame(resolve));
            const cell = cells[row];
            // The first character of the row in the coloured text.
            const walker = document.createTreeWalker(
              layer,
              NodeFilter.SHOW_TEXT,
            );
            let line = 0;
            let top = Number.NaN;
            for (
              let node = walker.nextNode();
              node !== null && Number.isNaN(top);
              node = walker.nextNode()
            ) {
              const text = (node as Text).data;
              for (let at = 0; at < text.length; at += 1) {
                if (line === row) {
                  const range = document.createRange();
                  range.setStart(node, at);
                  range.setEnd(node, at + 1);
                  top = range.getClientRects()[0]?.top ?? Number.NaN;
                  break;
                }
                if (text[at] === "\n") line += 1;
              }
            }
            measured.push({
              row,
              gutter: cell?.getBoundingClientRect().top ?? Number.NaN,
              text: top,
            });
          }
          return measured;
        });
      const offsets = rows.map((entry) => entry.text - entry.gutter);
      // The glyph box sits at the same distance from the top of its row in every row: no row drifts.
      expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThanOrEqual(
        0.01,
      );
    });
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
