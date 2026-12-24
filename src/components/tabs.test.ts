import { afterEach, describe, expect, it, vi } from "vitest";
import "./tabs.ts";

/**
 * Same jsdom limitations as `panel.test.ts` apply here — see
 * `.vibe/decisions/006-token-css-tested-structurally-not-computed.md`.
 * Token usage is checked structurally against the component's own shadow
 * stylesheet text, not via computed style.
 */
function hostStyleText(element: Element): string {
  return element.shadowRoot?.querySelector("style")?.textContent ?? "";
}

/** slotchange fires as a queued microtask; flush it before asserting on dynamic child changes. */
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function mountTabs(innerHTML: string): HTMLElement {
  const tabs = document.createElement("wuik-tabs");
  tabs.innerHTML = innerHTML;
  document.body.appendChild(tabs);
  return tabs;
}

function tabButtons(tabs: HTMLElement): HTMLButtonElement[] {
  return Array.from(tabs.shadowRoot?.querySelectorAll('[role="tab"]') ?? []);
}

const TWO_TABS = `
  <wuik-tab-panel label="Details">Details content</wuik-tab-panel>
  <wuik-tab-panel label="History">History content</wuik-tab-panel>
`;

const THREE_TABS = `
  <wuik-tab-panel label="One">One content</wuik-tab-panel>
  <wuik-tab-panel label="Two">Two content</wuik-tab-panel>
  <wuik-tab-panel label="Three">Three content</wuik-tab-panel>
`;

describe("wuik-tabs + wuik-tab-panel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("builds a tab strip and shows only the first panel by default (nominal)", () => {
    const tabs = mountTabs(TWO_TABS);
    const buttons = tabButtons(tabs);
    const panels = tabs.querySelectorAll("wuik-tab-panel");

    expect(buttons.map((b) => b.textContent)).toEqual(["Details", "History"]);
    expect((panels[0] as HTMLElement).hidden).toBe(false);
    expect((panels[1] as HTMLElement).hidden).toBe(true);
  });

  it("wires ARIA roles and the tab/panel relationship", () => {
    const tabs = mountTabs(TWO_TABS);
    const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
    const buttons = tabButtons(tabs);
    const panels = Array.from(tabs.querySelectorAll("wuik-tab-panel"));

    expect(tablist).not.toBeNull();
    panels.forEach((panel, index) => {
      expect(panel.getAttribute("role")).toBe("tabpanel");
      expect(buttons[index].getAttribute("aria-controls")).toBe(panel.id);
      expect(buttons[index].textContent).toBe(panel.getAttribute("label"));
      // aria-labelledby cannot name the panel: the tab is in the strip's shadow
      // tree, the panel in the page's, and an id does not cross that line.
      expect(panel.getAttribute("aria-label")).toBe(
        panel.getAttribute("label"),
      );
      expect(panel.hasAttribute("aria-labelledby")).toBe(false);
    });
    expect(buttons[0].getAttribute("aria-selected")).toBe("true");
    expect(buttons[1].getAttribute("aria-selected")).toBe("false");
  });

  it("maintains a roving tabindex: only the selected tab is in the page tab order", () => {
    const tabs = mountTabs(TWO_TABS);
    const buttons = tabButtons(tabs);
    expect(buttons[0].tabIndex).toBe(0);
    expect(buttons[1].tabIndex).toBe(-1);
  });

  it("selects a tab on click, updating selection, visibility and tabindex", () => {
    const tabs = mountTabs(TWO_TABS);
    const buttons = tabButtons(tabs);
    const panels = tabs.querySelectorAll("wuik-tab-panel");

    buttons[1].click();

    expect(buttons[1].getAttribute("aria-selected")).toBe("true");
    expect(buttons[0].getAttribute("aria-selected")).toBe("false");
    expect(buttons[1].tabIndex).toBe(0);
    expect(buttons[0].tabIndex).toBe(-1);
    expect((panels[0] as HTMLElement).hidden).toBe(true);
    expect((panels[1] as HTMLElement).hidden).toBe(false);
  });

  it("moves selection with ArrowRight/ArrowLeft and wraps around at the ends (automatic activation, decision 004)", () => {
    const tabs = mountTabs(THREE_TABS);
    const buttons = tabButtons(tabs);

    buttons[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    expect(buttons[1].getAttribute("aria-selected")).toBe("true");

    buttons[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    expect(buttons[2].getAttribute("aria-selected")).toBe("true");

    buttons[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    expect(buttons[0].getAttribute("aria-selected")).toBe("true");

    buttons[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
    expect(buttons[2].getAttribute("aria-selected")).toBe("true");
  });

  it("jumps to the first/last tab with Home/End", () => {
    const tabs = mountTabs(THREE_TABS);
    const buttons = tabButtons(tabs);

    buttons[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true }),
    );
    expect(buttons[2].getAttribute("aria-selected")).toBe("true");

    buttons[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
    );
    expect(buttons[0].getAttribute("aria-selected")).toBe("true");
  });

  it("moves focus to the newly selected tab when the previously focused tab is navigated away from", () => {
    const tabs = mountTabs(THREE_TABS);
    const buttons = tabButtons(tabs);
    buttons[0].focus();

    buttons[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );

    expect(tabs.shadowRoot?.activeElement).toBe(buttons[1]);
  });

  it("moves focus out of a panel to the new tab when selection changes while focus is inside the hidden panel (edge case)", () => {
    const tabs = mountTabs(
      '<wuik-tab-panel label="One"><button id="inside">Inside</button></wuik-tab-panel><wuik-tab-panel label="Two">Two</wuik-tab-panel>',
    );
    const buttons = tabButtons(tabs);
    const insideButton = tabs.querySelector("#inside") as HTMLButtonElement;
    insideButton.focus();
    expect(document.activeElement).toBe(insideButton);

    buttons[1].click();

    expect(tabs.shadowRoot?.activeElement).toBe(buttons[1]);
  });

  it("rebuilds the tab strip when a tab-panel is added dynamically (edge case)", async () => {
    const tabs = mountTabs(TWO_TABS);
    const extra = document.createElement("wuik-tab-panel");
    extra.setAttribute("label", "Extra");
    extra.textContent = "Extra content";
    tabs.appendChild(extra);
    await flushMicrotasks();

    const buttons = tabButtons(tabs);
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Details",
      "History",
      "Extra",
    ]);
  });

  it("clamps the selection when the selected tab-panel is removed (edge case)", async () => {
    const tabs = mountTabs(THREE_TABS);
    const buttons = tabButtons(tabs);
    buttons[2].click();
    expect(buttons[2].getAttribute("aria-selected")).toBe("true");

    tabs.querySelectorAll("wuik-tab-panel")[2].remove();
    await flushMicrotasks();

    const remainingButtons = tabButtons(tabs);
    expect(remainingButtons).toHaveLength(2);
    expect(remainingButtons[1].getAttribute("aria-selected")).toBe("true");
  });

  it("does not throw and shows no tabs when mounted with no tab-panel children at all (error/edge case)", () => {
    expect(() => mountTabs("")).not.toThrow();
    const tabs = document.querySelector("wuik-tabs") as HTMLElement;
    expect(tabButtons(tabs)).toHaveLength(0);
  });

  describe("vertical orientation (backlog item 017)", () => {
    it("sets aria-orientation on the tablist and moves selection with ArrowDown/ArrowUp, wrapping at the ends (nominal)", () => {
      const tabs = mountTabs(THREE_TABS);
      tabs.setAttribute("orientation", "vertical");
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      const buttons = tabButtons(tabs);

      expect(tablist?.getAttribute("aria-orientation")).toBe("vertical");

      buttons[0].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      expect(buttons[1].getAttribute("aria-selected")).toBe("true");

      buttons[1].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      expect(buttons[2].getAttribute("aria-selected")).toBe("true");

      buttons[2].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      expect(buttons[0].getAttribute("aria-selected")).toBe("true");

      buttons[0].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
      );
      expect(buttons[2].getAttribute("aria-selected")).toBe("true");
    });

    it("still jumps to the first/last tab with Home/End in vertical orientation (edge case)", () => {
      const tabs = mountTabs(THREE_TABS);
      tabs.setAttribute("orientation", "vertical");
      const buttons = tabButtons(tabs);

      buttons[0].dispatchEvent(
        new KeyboardEvent("keydown", { key: "End", bubbles: true }),
      );
      expect(buttons[2].getAttribute("aria-selected")).toBe("true");

      buttons[2].dispatchEvent(
        new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
      );
      expect(buttons[0].getAttribute("aria-selected")).toBe("true");
    });

    it("ignores ArrowLeft/ArrowRight in vertical orientation and ignores ArrowUp/ArrowDown in horizontal orientation (edge case)", () => {
      const verticalTabs = mountTabs(THREE_TABS);
      verticalTabs.setAttribute("orientation", "vertical");
      const verticalButtons = tabButtons(verticalTabs);
      verticalButtons[0].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      expect(verticalButtons[0].getAttribute("aria-selected")).toBe("true");

      const horizontalTabs = mountTabs(THREE_TABS);
      const horizontalButtons = tabButtons(horizontalTabs);
      horizontalButtons[0].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      expect(horizontalButtons[0].getAttribute("aria-selected")).toBe("true");
    });

    it("falls back to horizontal layout and keyboard behavior for an invalid orientation value (error case)", () => {
      const tabs = mountTabs(THREE_TABS);
      tabs.setAttribute("orientation", "diagonal");
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      const buttons = tabButtons(tabs);

      expect(tablist?.hasAttribute("aria-orientation")).toBe(false);

      buttons[0].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      expect(buttons[1].getAttribute("aria-selected")).toBe("true");

      buttons[1].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      expect(buttons[1].getAttribute("aria-selected")).toBe("true");
    });

    it("does not set aria-orientation by default (horizontal)", () => {
      const tabs = mountTabs(TWO_TABS);
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(tablist?.hasAttribute("aria-orientation")).toBe(false);
    });
  });

  describe("token-based styling (no consumer CSS required, verified structurally — see decision 006)", () => {
    it("references the accent, text-secondary and focus-ring tokens", () => {
      const tabs = mountTabs(TWO_TABS);
      const css = hostStyleText(tabs);
      expect(css).toContain("var(--wuik-color-primary)");
      expect(css).toContain("var(--wuik-color-text-muted)");
      expect(css).toContain("var(--wuik-color-focus)");
    });

    it("never hardcodes a literal color, so it follows the active theme automatically", () => {
      const tabs = mountTabs(TWO_TABS);
      const css = hostStyleText(tabs);
      expect(css).not.toMatch(/#[0-9a-f]{3,8}/i);
    });
  });

  describe("wuik-tab-change event: telling an arrow from an activation", () => {
    function listenTo(tabs: HTMLElement) {
      const listener = vi.fn();
      tabs.addEventListener("wuik-tab-change", listener);
      return listener;
    }

    function key(button: HTMLElement, name: string): void {
      button.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true }),
      );
    }

    it("reports an arrow key as trigger navigation, with the new index and panel", () => {
      const tabs = mountTabs(THREE_TABS);
      const listener = listenTo(tabs);
      key(tabButtons(tabs)[0], "ArrowRight");
      expect(listener).toHaveBeenCalledOnce();
      expect(listener.mock.calls[0][0].detail).toEqual({
        index: 1,
        panel: tabs.querySelectorAll("wuik-tab-panel")[1],
        trigger: "navigation",
      });
    });

    it("reports Home and End as navigation too", () => {
      const tabs = mountTabs(THREE_TABS);
      const listener = listenTo(tabs);
      key(tabButtons(tabs)[0], "End");
      key(tabButtons(tabs)[2], "Home");
      expect(listener.mock.calls.map((call) => call[0].detail.trigger)).toEqual(
        ["navigation", "navigation"],
      );
      expect(listener.mock.calls.map((call) => call[0].detail.index)).toEqual([
        2, 0,
      ]);
    });

    it("reports a click, which is also what Enter and Space on a tab produce, as trigger activation", () => {
      const tabs = mountTabs(THREE_TABS);
      const listener = listenTo(tabs);
      tabButtons(tabs)[2].click();
      expect(listener).toHaveBeenCalledOnce();
      expect(listener.mock.calls[0][0].detail.index).toBe(2);
      expect(listener.mock.calls[0][0].detail.trigger).toBe("activation");
    });

    it("reports an activation of the already selected tab, so an app can move focus on Enter (edge case)", () => {
      const tabs = mountTabs(THREE_TABS);
      const listener = listenTo(tabs);
      tabButtons(tabs)[0].click();
      expect(listener).toHaveBeenCalledOnce();
      expect(listener.mock.calls[0][0].detail.index).toBe(0);
      expect(listener.mock.calls[0][0].detail.trigger).toBe("activation");
    });

    it("reports the vertical arrows as navigation and ignores the horizontal ones", () => {
      const tabs = mountTabs(THREE_TABS);
      tabs.setAttribute("orientation", "vertical");
      const listener = listenTo(tabs);
      key(tabButtons(tabs)[0], "ArrowRight");
      expect(listener).not.toHaveBeenCalled();
      key(tabButtons(tabs)[0], "ArrowDown");
      expect(listener.mock.calls[0][0].detail.trigger).toBe("navigation");
    });

    it("does not fire for the initial render or for panels added later (edge case)", async () => {
      const tabs = mountTabs(TWO_TABS);
      const listener = listenTo(tabs);
      const panel = document.createElement("wuik-tab-panel");
      panel.setAttribute("label", "Third");
      tabs.appendChild(panel);
      await flushMicrotasks();
      expect(listener).not.toHaveBeenCalled();
    });

    it("bubbles out of the shadow tree to a listener on an ancestor", () => {
      const tabs = mountTabs(THREE_TABS);
      const onBody = vi.fn();
      document.body.addEventListener("wuik-tab-change", onBody);
      tabButtons(tabs)[1].click();
      document.body.removeEventListener("wuik-tab-change", onBody);
      expect(onBody).toHaveBeenCalledOnce();
    });
  });

  describe("scroll hint on a strip wider than its space", () => {
    type Metrics = {
      client: number;
      scroll: number;
      position: number;
    };

    function setMetrics(
      tabs: HTMLElement,
      vertical: boolean,
      { client, scroll, position }: Metrics,
    ): HTMLElement {
      const tablist = tabs.shadowRoot?.querySelector(
        '[role="tablist"]',
      ) as HTMLElement;
      const names = vertical
        ? ["clientHeight", "scrollHeight", "scrollTop"]
        : ["clientWidth", "scrollWidth", "scrollLeft"];
      const values = [client, scroll, position];
      names.forEach((name, i) => {
        Object.defineProperty(tablist, name, {
          value: values[i],
          configurable: true,
        });
      });
      tablist.dispatchEvent(new Event("scroll"));
      return tablist;
    }

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("shows nothing when every tab fits", () => {
      const tabs = mountTabs(THREE_TABS);
      const tablist = setMetrics(tabs, false, {
        client: 300,
        scroll: 300,
        position: 0,
      });
      expect(tablist.classList.contains("can-scroll-start")).toBe(false);
      expect(tablist.classList.contains("can-scroll-end")).toBe(false);
    });

    it("hints that more tabs are hidden after the visible ones, at the start of the strip", () => {
      const tabs = mountTabs(THREE_TABS);
      const tablist = setMetrics(tabs, false, {
        client: 300,
        scroll: 520,
        position: 0,
      });
      expect(tablist.classList.contains("can-scroll-end")).toBe(true);
      expect(tablist.classList.contains("can-scroll-start")).toBe(false);
    });

    it("hints on both sides in the middle of the strip, and only at the start once scrolled to the end", () => {
      const tabs = mountTabs(THREE_TABS);
      const middle = setMetrics(tabs, false, {
        client: 300,
        scroll: 520,
        position: 100,
      });
      expect(middle.classList.contains("can-scroll-start")).toBe(true);
      expect(middle.classList.contains("can-scroll-end")).toBe(true);
      const end = setMetrics(tabs, false, {
        client: 300,
        scroll: 520,
        position: 220,
      });
      expect(end.classList.contains("can-scroll-start")).toBe(true);
      expect(end.classList.contains("can-scroll-end")).toBe(false);
    });

    it("ignores a sub-pixel remainder at the end (edge case)", () => {
      const tabs = mountTabs(THREE_TABS);
      const tablist = setMetrics(tabs, false, {
        client: 300,
        scroll: 520,
        position: 219.5,
      });
      expect(tablist.classList.contains("can-scroll-end")).toBe(false);
    });

    it("measures the height, not the width, in vertical orientation", () => {
      const tabs = mountTabs(THREE_TABS);
      tabs.setAttribute("orientation", "vertical");
      const tablist = setMetrics(tabs, true, {
        client: 100,
        scroll: 240,
        position: 0,
      });
      expect(tablist.classList.contains("can-scroll-end")).toBe(true);
    });

    it("re-measures when the strip is resized", () => {
      let notify: () => void = () => {};
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            notify = callback;
          }
          observe() {}
          disconnect() {}
        },
      );
      const tabs = mountTabs(THREE_TABS);
      const tablist = tabs.shadowRoot?.querySelector(
        '[role="tablist"]',
      ) as HTMLElement;
      for (const [name, value] of [
        ["clientWidth", 300],
        ["scrollWidth", 520],
        ["scrollLeft", 0],
      ] as const) {
        Object.defineProperty(tablist, name, { value, configurable: true });
      }
      notify();
      expect(tablist.classList.contains("can-scroll-end")).toBe(true);
    });

    it("fades the strip's edges through a mask built from tokens only", () => {
      const css = hostStyleText(mountTabs(THREE_TABS));
      expect(css).toMatch(/\.can-scroll-end[^{]*{[^}]*mask-image/);
      expect(css).toMatch(/\.can-scroll-start[^{]*{[^}]*mask-image/);
      expect(css).toMatch(/mask-image:[^;]*var\(--wuik-space-5\)/);
    });
  });

  describe("selecting a tab from the app's code", () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    function events(tabs: HTMLElement) {
      const seen: { index: number; trigger: string }[] = [];
      tabs.addEventListener("wuik-tab-change", (event) => {
        const { index, trigger } = (event as CustomEvent).detail;
        seen.push({ index, trigger });
      });
      return seen;
    }

    it("shows the panel of select(index) and marks its tab, as a click would", () => {
      const tabs = mountTabs(THREE_TABS) as HTMLElement & {
        select(index: number): void;
      };
      tabs.select(2);
      const buttons = tabButtons(tabs);
      const panels = tabs.querySelectorAll("wuik-tab-panel");
      expect(buttons.map((b) => b.getAttribute("aria-selected"))).toEqual([
        "false",
        "false",
        "true",
      ]);
      expect(buttons.map((b) => b.tabIndex)).toEqual([-1, -1, 0]);
      expect([...panels].map((p) => (p as HTMLElement).hidden)).toEqual([
        true,
        true,
        false,
      ]);
    });

    it("tells the app's change from a user's with trigger api", () => {
      const tabs = mountTabs(THREE_TABS) as HTMLElement & {
        select(index: number): void;
      };
      const seen = events(tabs);
      tabs.select(1);
      tabButtons(tabs)[2].click();
      expect(seen).toEqual([
        { index: 1, trigger: "api" },
        { index: 2, trigger: "activation" },
      ]);
    });

    it("has selectedIndex, read after a user's change and written like select", () => {
      const tabs = mountTabs(THREE_TABS) as HTMLElement & {
        selectedIndex: number;
      };
      expect(tabs.selectedIndex).toBe(0);
      tabButtons(tabs)[1].click();
      expect(tabs.selectedIndex).toBe(1);
      tabs.selectedIndex = 2;
      expect(tabButtons(tabs)[2].getAttribute("aria-selected")).toBe("true");
      expect(tabs.selectedIndex).toBe(2);
    });

    it("leaves the focus where it is: on the tab of the strip, on a control of the panel, or elsewhere", () => {
      const tabs = mountTabs(
        '<wuik-tab-panel label="A"><input id="in-a" /></wuik-tab-panel><wuik-tab-panel label="B">B</wuik-tab-panel>',
      ) as HTMLElement & { select(index: number): void };
      const outside = document.createElement("button");
      document.body.appendChild(outside);

      outside.focus();
      tabs.select(1);
      expect(document.activeElement).toBe(outside);

      tabs.select(0);
      tabButtons(tabs)[0].focus();
      tabs.select(1);
      expect(tabs.shadowRoot?.activeElement).toBe(tabButtons(tabs)[0]);
    });

    it("does not report a selection that changes nothing", () => {
      const tabs = mountTabs(THREE_TABS) as HTMLElement & {
        select(index: number): void;
      };
      const seen = events(tabs);
      tabs.select(0);
      expect(seen).toEqual([]);
    });

    it("ignores an index that is not a tab, with no wrap-around and no event", () => {
      const tabs = mountTabs(THREE_TABS) as HTMLElement & {
        select(index: number): void;
        selectedIndex: number;
      };
      const seen = events(tabs);
      for (const bad of [-1, 3, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
        tabs.select(bad);
      }
      expect(tabs.selectedIndex).toBe(0);
      expect(seen).toEqual([]);
    });

    it("does nothing without panels, and keeps working once they come", async () => {
      const tabs = mountTabs("") as HTMLElement & {
        select(index: number): void;
        selectedIndex: number;
      };
      tabs.select(1);
      tabs.insertAdjacentHTML("beforeend", THREE_TABS);
      await flush();
      expect(tabs.selectedIndex).toBe(0);
      tabs.select(1);
      expect(tabs.selectedIndex).toBe(1);
    });

    it("brings the selected tab into view when the strip scrolls", () => {
      const tabs = mountTabs(THREE_TABS) as HTMLElement & {
        select(index: number): void;
      };
      const tablist = tabs.shadowRoot?.querySelector(
        '[role="tablist"]',
      ) as HTMLElement;
      const buttons = tabButtons(tabs);
      Object.defineProperty(tablist, "clientWidth", {
        value: 100,
        configurable: true,
      });
      Object.defineProperty(tablist, "scrollWidth", {
        value: 300,
        configurable: true,
      });
      buttons.forEach((button, i) => {
        Object.defineProperty(button, "offsetLeft", {
          value: i * 100,
          configurable: true,
        });
        Object.defineProperty(button, "offsetWidth", {
          value: 100,
          configurable: true,
        });
      });
      tabs.select(2);
      expect(tablist.scrollLeft).toBe(200);
      tabs.select(0);
      expect(tablist.scrollLeft).toBe(0);
    });
  });

  describe("arrows at the ends of a strip that does not fit", () => {
    function measure(
      tabs: HTMLElement,
      {
        strip,
        client,
        scroll,
        position,
      }: { strip: number; client: number; scroll: number; position: number },
    ) {
      const root = tabs.shadowRoot as ShadowRoot;
      const tablist = root.querySelector('[role="tablist"]') as HTMLElement;
      const stripEl = root.querySelector(".strip") as HTMLElement;
      Object.defineProperty(stripEl, "clientWidth", {
        value: strip,
        configurable: true,
      });
      for (const [name, value] of [
        ["clientWidth", client],
        ["scrollWidth", scroll],
        ["scrollLeft", position],
      ] as const) {
        Object.defineProperty(tablist, name, { value, configurable: true });
      }
      tablist.dispatchEvent(new Event("scroll"));
      return {
        stripEl,
        tablist,
        start: root.querySelector(
          'button[data-scroll="start"]',
        ) as HTMLButtonElement,
        end: root.querySelector(
          'button[data-scroll="end"]',
        ) as HTMLButtonElement,
      };
    }

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("shows no arrow while every tab fits", () => {
      const tabs = mountTabs(THREE_TABS);
      const { stripEl } = measure(tabs, {
        strip: 400,
        client: 400,
        scroll: 300,
        position: 0,
      });
      expect(stripEl.classList.contains("has-overflow")).toBe(false);
    });

    it("shows both arrows when the tabs need more width than the strip has, the one on the side with nothing more disabled", () => {
      const tabs = mountTabs(THREE_TABS);
      const first = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 520,
        position: 0,
      });
      expect(first.stripEl.classList.contains("has-overflow")).toBe(true);
      expect(first.start.disabled).toBe(true);
      expect(first.end.disabled).toBe(false);
      const last = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 520,
        position: 280,
      });
      expect(last.start.disabled).toBe(false);
      expect(last.end.disabled).toBe(true);
    });

    it("decides from the room the strip has without arrows, so that showing them cannot hide them again", () => {
      const tabs = mountTabs(THREE_TABS);
      const { stripEl } = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 290,
        position: 0,
      });
      expect(stripEl.classList.contains("has-overflow")).toBe(false);
    });

    it("is not a stop of the Tab key and is hidden from screen readers, which have the arrow keys of the tabs", () => {
      const tabs = mountTabs(THREE_TABS);
      const { start, end } = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 520,
        position: 100,
      });
      for (const arrow of [start, end]) {
        expect(arrow.tabIndex).toBe(-1);
        expect(arrow.getAttribute("aria-hidden")).toBe("true");
      }
    });

    it("scrolls the strip by most of its width on a click, smoothly", () => {
      const tabs = mountTabs(THREE_TABS);
      const { tablist, start, end } = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 520,
        position: 100,
      });
      const scrollBy = vi.fn();
      tablist.scrollBy = scrollBy;
      end.click();
      start.click();
      expect(scrollBy.mock.calls).toEqual([
        [{ left: 180, behavior: "smooth" }],
        [{ left: -180, behavior: "smooth" }],
      ]);
    });

    it("scrolls at once, without animation, for a user who asks for reduced motion", () => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
      }));
      const tabs = mountTabs(THREE_TABS);
      const { tablist, end } = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 520,
        position: 0,
      });
      const scrollBy = vi.fn();
      tablist.scrollBy = scrollBy;
      end.click();
      expect(scrollBy).toHaveBeenCalledWith({ left: 180, behavior: "auto" });
    });

    it("has no arrow on a vertical strip, which keeps only the fade", () => {
      const tabs = mountTabs(THREE_TABS);
      tabs.setAttribute("orientation", "vertical");
      const { stripEl } = measure(tabs, {
        strip: 300,
        client: 240,
        scroll: 520,
        position: 0,
      });
      expect(stripEl.classList.contains("has-overflow")).toBe(false);
    });
  });

  describe("relabelling a tab", () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    it("follows the label attribute of its panel: the tab's text and the panel's name", async () => {
      const tabs = mountTabs(TWO_TABS);
      await flush();
      const panel = tabs.querySelector("wuik-tab-panel") as HTMLElement;
      panel.setAttribute("label", "Aperçu");
      await flush();
      expect(tabButtons(tabs)[0].textContent).toBe("Aperçu");
      expect(panel.getAttribute("aria-label")).toBe("Aperçu");
      expect(tabButtons(tabs)[1].textContent).toBe("History");
    });

    it("keeps the selection and the focus on the tab when its text changes", async () => {
      const tabs = mountTabs(TWO_TABS);
      await flush();
      const buttons = tabButtons(tabs);
      buttons[1].click();
      buttons[1].focus();
      const panel = tabs.querySelectorAll("wuik-tab-panel")[1] as HTMLElement;
      panel.setAttribute("label", "Historique");
      await flush();
      expect(tabButtons(tabs)[1]).toBe(buttons[1]);
      expect(buttons[1].getAttribute("aria-selected")).toBe("true");
      expect(tabs.shadowRoot?.activeElement).toBe(buttons[1]);
      expect(buttons[1].textContent).toBe("Historique");
    });

    it("also follows a panel added later", async () => {
      const tabs = mountTabs(TWO_TABS);
      await flush();
      tabs.insertAdjacentHTML(
        "beforeend",
        '<wuik-tab-panel label="Third">3</wuik-tab-panel>',
      );
      await flush();
      const added = tabs.querySelectorAll("wuik-tab-panel")[2] as HTMLElement;
      added.setAttribute("label", "Troisième");
      await flush();
      expect(tabButtons(tabs)[2].textContent).toBe("Troisième");
    });
  });
});
