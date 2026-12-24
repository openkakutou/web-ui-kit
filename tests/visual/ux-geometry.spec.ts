import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { waitForVisualReady } from "../../src/testing/visual-preset.ts";

/**
 * Real-browser checks for what jsdom cannot measure (layout, computed style,
 * the native file chooser): backlog item 037. The pictures of the same
 * states live in `dev-preview.visual.spec.ts`.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await waitForVisualReady(page);
});

async function centreY(page: Page, selector: string): Promise<number> {
  const box = await page.locator(selector).boundingBox();
  if (!box) {
    throw new Error(`${selector} has no box`);
  }
  return box.y + box.height / 2;
}

for (const heading of [
  { dialog: "#dialog-default", slotted: "#dialog-default [slot=heading]" },
  { dialog: "#dialog-h3", slotted: "#dialog-h3 [slot=heading]" },
]) {
  test(`dialog ${heading.dialog}: the heading and the close button share one horizontal axis`, async ({
    page,
  }) => {
    await page.evaluate((id) => {
      (
        document.querySelector(id) as HTMLElement & { showModal(): void }
      ).showModal();
    }, heading.dialog);
    const closeButton = `${heading.dialog} >> button.close`;

    const difference = Math.abs(
      (await centreY(page, heading.slotted)) -
        (await centreY(page, closeButton)),
    );

    expect(difference).toBeLessThanOrEqual(1);
  });

  test(`dialog ${heading.dialog}: the heading is drawn larger and bolder than the body text`, async ({
    page,
  }) => {
    await page.evaluate((id) => {
      (
        document.querySelector(id) as HTMLElement & { showModal(): void }
      ).showModal();
    }, heading.dialog);
    const styles = await page.evaluate(({ slotted, dialog }) => {
      const headingStyle = getComputedStyle(
        document.querySelector(slotted) as Element,
      );
      const bodyStyle = getComputedStyle(
        document.querySelector(`${dialog} p`) as Element,
      );
      return {
        headingSize: Number.parseFloat(headingStyle.fontSize),
        bodySize: Number.parseFloat(bodyStyle.fontSize),
        headingWeight: Number.parseInt(headingStyle.fontWeight, 10),
        headingMargin: headingStyle.marginTop,
      };
    }, heading);

    expect(styles.headingSize).toBeGreaterThan(styles.bodySize);
    expect(styles.headingWeight).toBeGreaterThanOrEqual(700);
    expect(styles.headingMargin).toBe("0px");
  });
}

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 800 },
]) {
  test(`app shell with an empty sidebar at ${viewport.width}px: main starts at the left edge and a long title does not widen the shell`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const measures = await page.evaluate(() => {
      const shell = document.querySelector("#shell-long-title") as HTMLElement;
      const main = shell.shadowRoot?.querySelector(
        "slot:not([name])",
      ) as HTMLElement;
      const toolbar = shell.shadowRoot?.querySelector(
        'slot[name="toolbar"]',
      ) as HTMLElement;
      return {
        mainLeft:
          main.getBoundingClientRect().left -
          shell.getBoundingClientRect().left,
        mainWidth: main.getBoundingClientRect().width,
        toolbarWidth: toolbar.getBoundingClientRect().width,
        shellWidth: shell.getBoundingClientRect().width,
        shellScrollWidth: shell.scrollWidth,
      };
    });

    expect(measures.mainLeft).toBe(0);
    expect(measures.mainWidth).toBe(measures.shellWidth);
    expect(measures.toolbarWidth).toBe(measures.shellWidth);
    expect(measures.shellScrollWidth).toBe(measures.shellWidth);
  });
}

test("app shell with a sidebar keeps it beside the main area", async ({
  page,
}) => {
  const measures = await page.evaluate(() => {
    const shell = document.querySelector("#shell-full") as HTMLElement;
    const sidebar = shell.querySelector("[slot=sidebar]") as HTMLElement;
    const main = shell.shadowRoot?.querySelector(
      "slot:not([name])",
    ) as HTMLElement;
    return {
      sidebarRight: sidebar.getBoundingClientRect().right,
      sidebarWidth: sidebar.getBoundingClientRect().width,
      mainLeft: main.getBoundingClientRect().left,
    };
  });

  expect(measures.sidebarWidth).toBeGreaterThan(0);
  expect(measures.mainLeft).toBe(measures.sidebarRight);
});

test("hidden attribute: a hidden button, spinner, file button and tag take no space, visible ones still show", async ({
  page,
}) => {
  const displays = await page.evaluate(() => {
    const display = (selector: string) =>
      getComputedStyle(document.querySelector(selector) as Element).display;
    return {
      button: display("#hidden-button"),
      spinner: display("#hidden-spinner"),
      fileButton: display("#hidden-file-button"),
      tag: display("#hidden-tag"),
      visibleButton: display("#section-hidden wuik-button:not([hidden])"),
    };
  });

  expect(displays.button).toBe("none");
  expect(displays.spinner).toBe("none");
  expect(displays.fileButton).toBe("none");
  expect(displays.tag).toBe("none");
  expect(displays.visibleButton).not.toBe("none");
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 800 },
]) {
  for (const id of ["#hint-edge-left", "#hint-edge-right"]) {
    test(`help hint ${id} at ${viewport.width}px: the popover stays inside the viewport`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.locator(id).click();

      const edges = await page.evaluate((selector) => {
        const hint = document.querySelector(selector) as HTMLElement;
        const pop = hint.shadowRoot?.querySelector(".pop") as HTMLElement;
        const rect = pop.getBoundingClientRect();
        return {
          visible: !pop.hidden,
          left: rect.left,
          right: rect.right,
          viewport: document.documentElement.clientWidth,
        };
      }, id);

      expect(edges.visible).toBe(true);
      expect(edges.left).toBeGreaterThanOrEqual(8);
      expect(edges.right).toBeLessThanOrEqual(edges.viewport - 8);
    });
  }
}

test("tabs: the strip fades the edge that hides tabs, and only while some are hidden", async ({
  page,
}) => {
  const read = (selector: string) =>
    page.evaluate((id) => {
      const tablist = (
        document.querySelector(id) as HTMLElement
      ).shadowRoot?.querySelector('[role="tablist"]') as HTMLElement;
      return {
        end: tablist.classList.contains("can-scroll-end"),
        start: tablist.classList.contains("can-scroll-start"),
        mask: getComputedStyle(tablist).maskImage,
      };
    }, selector);

  for (const id of ["#tabs-overflow-horizontal", "#tabs-overflow-vertical"]) {
    const initial = await read(id);
    expect(initial.end, `${id} hints at hidden tabs`).toBe(true);
    expect(initial.start).toBe(false);
    expect(initial.mask).not.toBe("none");

    await page.evaluate((selector) => {
      const tablist = (
        document.querySelector(selector) as HTMLElement
      ).shadowRoot?.querySelector('[role="tablist"]') as HTMLElement;
      tablist.scrollTo(tablist.scrollWidth, tablist.scrollHeight);
    }, id);
    await expect.poll(async () => (await read(id)).end).toBe(false);
    expect((await read(id)).start).toBe(true);
  }

  const fitting = await page.evaluate(() => {
    const tablist = (
      document.querySelector("#tabs-demo") as HTMLElement
    ).shadowRoot?.querySelector('[role="tablist"]') as HTMLElement;
    return getComputedStyle(tablist).maskImage;
  });
  expect(fitting).toBe("none");
});

test("tabs: an arrow key reports navigation and Enter reports activation", async ({
  page,
}) => {
  await page.evaluate(() => {
    const tabs = document.querySelector("#tabs-demo") as HTMLElement;
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    tabs.addEventListener("wuik-tab-change", (event) => {
      const { index, trigger } = (event as CustomEvent).detail;
      seen.push(`${trigger}:${index}`);
    });
  });
  await page.locator("#tabs-demo >> role=tab").first().focus();

  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");

  const seen = await page.evaluate(
    () => (window as unknown as { seen: string[] }).seen,
  );
  expect(seen).toEqual(["navigation:1", "activation:1"]);
});

test("file drop zone: shows a visible action and opens the chooser from open()", async ({
  page,
}) => {
  const action = page.locator("#drop-zone-action").locator(".action");
  await expect(action).toBeVisible();
  await expect(action).toHaveText("Choose files");

  const chooser = page.waitForEvent("filechooser");
  await page.evaluate(() => {
    (
      document.querySelector("#drop-zone-action") as HTMLElement & {
        open(): void;
      }
    ).open();
  });
  expect((await chooser).isMultiple()).toBe(false);
});

test("file drop zone: focus() puts the keyboard focus on the zone", async ({
  page,
}) => {
  await page.evaluate(() =>
    (document.querySelector("#drop-zone-action") as HTMLElement).focus(),
  );
  const focused = await page.evaluate(() => {
    const host = document.querySelector("#drop-zone-action") as HTMLElement;
    return (
      document.activeElement === host &&
      host.shadowRoot?.activeElement?.classList.contains("zone")
    );
  });
  expect(focused).toBe(true);
});

test("file drop zone: an error replaces the green accepted look and the success message, and reset() clears it", async ({
  page,
}) => {
  const state = () =>
    page.evaluate(() => {
      const host = document.querySelector("#drop-zone-error") as HTMLElement;
      const zone = host.shadowRoot?.querySelector(".zone") as HTMLElement;
      const probe = document.createElement("span");
      probe.style.color = "var(--wuik-color-error)";
      document.body.append(probe);
      const errorColour = getComputedStyle(probe).color;
      const success = document.createElement("span");
      success.style.color = "var(--wuik-color-success)";
      document.body.append(success);
      const successColour = getComputedStyle(success).color;
      probe.remove();
      success.remove();
      return {
        border: getComputedStyle(zone).borderTopColor,
        errorColour,
        successColour,
        status: (
          host.shadowRoot?.querySelector('[role="status"]') as HTMLElement
        ).textContent,
      };
    });

  const failed = await state();
  expect(failed.border).toBe(failed.errorColour);
  expect(failed.border).not.toBe(failed.successColour);
  expect(failed.status).toBe("kfm.def could not be loaded: no sprite file");

  await page.evaluate(() => {
    (
      document.querySelector("#drop-zone-error") as HTMLElement & {
        reset(): void;
      }
    ).reset();
  });
  // The zone's border colour is transitioned, so wait for it to settle.
  await expect
    .poll(async () => (await state()).border)
    .not.toBe(failed.errorColour);
  const cleared = await state();
  expect(cleared.status).toBe("");
  expect(cleared.border).not.toBe(cleared.successColour);
});

test("file button: a click opens the chooser, and the chosen files reach the app", async ({
  page,
}) => {
  await page.evaluate(() => {
    const names: string[] = [];
    (window as unknown as { chosen: string[] }).chosen = names;
    document
      .querySelector("#file-button-multiple")
      ?.addEventListener("wuik-files-selected", (event) => {
        for (const file of (event as CustomEvent).detail.files as File[]) {
          names.push(file.name);
        }
      });
  });

  const chooser = page.waitForEvent("filechooser");
  await page.locator("#file-button-multiple").click();
  const opened = await chooser;
  expect(opened.isMultiple()).toBe(true);
  await opened.setFiles([
    { name: "a.png", mimeType: "image/png", buffer: Buffer.from("a") },
    { name: "b.png", mimeType: "image/png", buffer: Buffer.from("b") },
  ]);

  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { chosen: string[] }).chosen),
    )
    .toEqual(["a.png", "b.png"]);
});

test("file button: the keyboard reaches it and Enter opens the chooser", async ({
  page,
}) => {
  await page
    .locator("#file-button-default")
    .evaluate((element) => (element as HTMLElement).focus());
  const chooser = page.waitForEvent("filechooser");
  await page.locator("#file-button-default").locator("button").focus();
  await page.keyboard.press("Enter");
  expect((await chooser).isMultiple()).toBe(false);
});

test("tag: an interactive tag takes a click, a disabled one does not", async ({
  page,
}) => {
  await page.evaluate(() => {
    (window as unknown as { clicks: number }).clicks = 0;
    for (const tag of document.querySelectorAll("#section-tags wuik-tag")) {
      tag.addEventListener("click", () => {
        (window as unknown as { clicks: number }).clicks += 1;
      });
    }
  });
  await page.locator("#tag-clickable").click();
  await page
    .locator("#section-tags wuik-tag[interactive][disabled]")
    .click({ force: true });
  await page.locator("#section-tags wuik-tag").first().click();

  // The plain tag is clickable text (a click always bubbles); only the disabled button is inert.
  expect(
    await page.evaluate(() => (window as unknown as { clicks: number }).clicks),
  ).toBe(2);
});

test("hidden attribute: every component of the page is hidden by it", async ({
  page,
}) => {
  const stillShown = await page.evaluate(() => {
    const names = new Set(
      [...document.querySelectorAll("*")]
        .map((element) => element.localName)
        .filter((name) => name.startsWith("wuik-")),
    );
    const shown: string[] = [];
    for (const name of names) {
      const element = document.createElement(name);
      element.hidden = true;
      document.body.append(element);
      if (getComputedStyle(element).display !== "none") shown.push(name);
      element.remove();
    }
    return { count: names.size, shown };
  });

  expect(stillShown.count).toBeGreaterThan(15);
  expect(stillShown.shown).toEqual([]);
});

test("Tab and Shift+Tab go round every control of a dialog, kit components included, and stay in it", async ({
  page,
}) => {
  await page.evaluate(() => {
    (
      document.querySelector("#dialog-tab") as HTMLElement & {
        showModal(): void;
      }
    ).showModal();
  });
  // The control that has the focus, down through the shadow roots, named by
  // the id of its outermost host in the dialog (the dialog's own is "close").
  const focused = () =>
    page.evaluate(() => {
      const dialog = document.querySelector("#dialog-tab") as HTMLElement;
      let active = document.activeElement;
      while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
      }
      if (!active || !dialog.contains(document.activeElement)) {
        return "outside";
      }
      return document.activeElement === dialog
        ? "close"
        : (document.activeElement?.id ?? "");
    });

  const order = [
    "tab-kit-input",
    "tab-native-input",
    "tab-first",
    "tab-last",
    "close",
  ];
  expect(await focused()).toBe("tab-kit-input");

  const forward: string[] = [];
  for (let press = 0; press < order.length; press += 1) {
    await page.keyboard.press("Tab");
    forward.push(await focused());
  }
  expect(forward).toEqual([...order.slice(1), "tab-kit-input"]);

  const backward: string[] = [];
  for (let press = 0; press < order.length; press += 1) {
    await page.keyboard.press("Shift+Tab");
    backward.push(await focused());
  }
  expect(backward).toEqual([
    "close",
    "tab-last",
    "tab-first",
    "tab-native-input",
    "tab-kit-input",
  ]);

  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(() =>
      document.querySelector("#dialog-tab")?.hasAttribute("open"),
    ),
  ).toBe(false);
});

test.describe("on a 390 px wide screen", () => {
  test.use({ viewport: { width: 390, height: 700 } });

  const inside = (box: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) =>
    box.x >= 0 &&
    box.y >= 0 &&
    box.x + box.width <= 390 &&
    box.y + box.height <= 700;

  for (const edge of [
    { name: "left", style: "left: 2px; top: 300px" },
    { name: "right", style: "right: 2px; top: 360px" },
    { name: "top", style: "left: 150px; top: 2px" },
    { name: "bottom", style: "left: 150px; bottom: 2px" },
  ]) {
    test(`a tooltip on a trigger at the ${edge.name} edge stays on the screen when the keyboard shows it`, async ({
      page,
    }) => {
      await page.evaluate((style) => {
        document.body.innerHTML = `<wuik-tooltip id="edge" text="A fairly long tooltip text that wraps onto lines" style="position: fixed; ${style}"><wuik-button icon aria-label="Add">+</wuik-button></wuik-tooltip>`;
      }, edge.style);
      await page.locator("#edge >> button").focus();
      const box = await page.locator("#edge >> .tip").boundingBox();
      if (!box) {
        throw new Error("the tooltip has no box");
      }
      expect(inside(box)).toBe(true);
    });
  }

  test("a tooltip open in a dialog takes the first Escape and leaves the dialog open", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.body.innerHTML = `<wuik-dialog id="d"><span slot="heading">Dialog</span><wuik-tooltip id="tip" text="A tip"><wuik-button icon aria-label="Add" id="add">+</wuik-button></wuik-tooltip></wuik-dialog>`;
      (
        document.querySelector("#d") as HTMLElement & { showModal(): void }
      ).showModal();
      (document.querySelector("#add") as HTMLElement)?.shadowRoot
        ?.querySelector("button")
        ?.focus();
    });
    await expect(page.locator("#tip >> .tip")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#tip >> .tip")).toBeHidden();
    expect(await page.locator("#d").getAttribute("open")).not.toBeNull();
    await page.keyboard.press("Escape");
    expect(await page.locator("#d").getAttribute("open")).toBeNull();
  });

  test("toasts keep a margin on both sides, whatever their text", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.body.innerHTML =
        "<wuik-toast-region id='r'></wuik-toast-region>";
      const region = document.querySelector("#r") as HTMLElement & {
        show(options: {
          message: string;
          variant?: string;
          duration?: number;
        }): void;
      };
      region.show({
        message:
          "Exported 12 files successfully to the folder you chose, with a long sentence that has to wrap",
        variant: "success",
        duration: 0,
      });
    });
    const box = await page.locator("wuik-toast").boundingBox();
    if (!box) {
      throw new Error("the toast has no box");
    }
    expect(box.x).toBeGreaterThanOrEqual(16);
    expect(box.x + box.width).toBeLessThanOrEqual(390 - 16);
  });

  test("a progress bar and an empty state fit the width of the screen", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.body.innerHTML =
        '<wuik-progress label="x" value="40"></wuik-progress><wuik-empty-state heading="Nothing" description="A long explanation of what to do, which has to wrap at this width without going sideways."></wuik-empty-state>';
    });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

test("an open wuik-dialog is visible to the test tool: its host has a box, and the dialog still takes the pointer", async ({
  page,
}) => {
  await expect(page.locator("#dialog-h3")).toBeHidden();
  await page.evaluate(() => {
    (
      document.querySelector("#dialog-h3") as HTMLElement & {
        showModal(): void;
      }
    ).showModal();
  });
  await expect(page.locator("#dialog-h3")).toBeVisible();
  await page.locator("#dialog-h3 >> button.close").click();
  await expect(page.locator("#dialog-h3")).toBeHidden();
});

test("a compact field's message bubble stays inside the window, even for a cell at the right edge", async ({
  page,
}) => {
  await page.evaluate(() => {
    document.body.innerHTML =
      '<div style="position: fixed; right: 2px; top: 100px;"><wuik-text-input id="edge" compact type="number" required aria-label="Duration" style="width: 64px;"></wuik-text-input></div>';
  });
  const input = page.locator("#edge >> input");
  await input.focus();
  await input.blur();
  await input.focus();
  const box = await page.locator("#edge >> .error").boundingBox();
  if (!box) throw new Error("the bubble has no box");
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.x).toBeGreaterThanOrEqual(0);
});
