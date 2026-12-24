import { afterEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./list-row.ts";

function mountRow(attributes: Record<string, string> = {}): HTMLElement {
  const row = document.createElement("wuik-list-row");
  row.innerHTML = 'StateDef 200<span slot="end">5</span>';
  for (const [name, value] of Object.entries(attributes)) {
    row.setAttribute(name, value);
  }
  document.body.appendChild(row);
  return row;
}

const inner = (host: Element) =>
  host.shadowRoot?.querySelector("button") as HTMLButtonElement;

const host2css = () =>
  mountRow().shadowRoot?.querySelector("style")?.textContent ?? "";

describe("wuik-list-row", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders a plain button with no disclosure semantics by default", () => {
    const host = mountRow();
    expect(inner(host).type).toBe("button");
    expect(inner(host).hasAttribute("aria-expanded")).toBe(false);
    expect(inner(host).hasAttribute("aria-current")).toBe(false);
  });

  it("marks the selected row with aria-current", () => {
    const host = mountRow({ selected: "" });
    expect(inner(host).getAttribute("aria-current")).toBe("true");
    host.removeAttribute("selected");
    expect(inner(host).hasAttribute("aria-current")).toBe(false);
  });

  it("is a disclosure when expandable, toggling expanded and aria-expanded on click", () => {
    const host = mountRow({ expandable: "" });
    const handler = vi.fn();
    host.addEventListener("wuik-toggle", handler);
    expect(inner(host).getAttribute("aria-expanded")).toBe("false");
    inner(host).click();
    expect(host.hasAttribute("expanded")).toBe(true);
    expect(inner(host).getAttribute("aria-expanded")).toBe("true");
    expect(handler.mock.calls[0][0].detail).toEqual({ expanded: true });
    inner(host).click();
    expect(host.hasAttribute("expanded")).toBe(false);
    expect(handler.mock.calls[1][0].detail).toEqual({ expanded: false });
  });

  it("starts expanded when the expanded attribute is present", () => {
    const host = mountRow({ expandable: "", expanded: "" });
    expect(inner(host).getAttribute("aria-expanded")).toBe("true");
  });

  it("does not toggle or emit wuik-toggle when not expandable (edge case)", () => {
    const host = mountRow();
    const handler = vi.fn();
    host.addEventListener("wuik-toggle", handler);
    inner(host).click();
    expect(handler).not.toHaveBeenCalled();
    expect(host.hasAttribute("expanded")).toBe(false);
  });

  it("disables the native button (error path: disabled row ignores clicks)", () => {
    const host = mountRow({ expandable: "", disabled: "" });
    const handler = vi.fn();
    host.addEventListener("wuik-toggle", handler);
    inner(host).click();
    expect(inner(host).disabled).toBe(true);
    expect(handler).not.toHaveBeenCalled();
  });

  it("stays focusable and exposes aria-disabled when the host has aria-disabled", () => {
    const host = mountRow({ "aria-disabled": "true" });
    expect(inner(host).getAttribute("aria-disabled")).toBe("true");
    expect(inner(host).disabled).toBe(false);
    inner(host).focus();
    expect(host.shadowRoot?.activeElement).toBe(inner(host));
  });

  it("removes the inner aria-disabled when the host attribute is removed or false", () => {
    const host = mountRow({ "aria-disabled": "true" });
    host.setAttribute("aria-disabled", "false");
    expect(inner(host).hasAttribute("aria-disabled")).toBe(false);
    host.setAttribute("aria-disabled", "true");
    host.removeAttribute("aria-disabled");
    expect(inner(host).hasAttribute("aria-disabled")).toBe(false);
  });

  it("ignores activation while aria-disabled: an expandable row does not toggle (edge case)", () => {
    const host = mountRow({ expandable: "", "aria-disabled": "true" });
    const handler = vi.fn();
    host.addEventListener("wuik-toggle", handler);
    inner(host).click();
    expect(handler).not.toHaveBeenCalled();
    expect(host.hasAttribute("expanded")).toBe(false);
    expect(inner(host).getAttribute("aria-expanded")).toBe("false");
  });

  it("toggles again once aria-disabled is removed", () => {
    const host = mountRow({ expandable: "", "aria-disabled": "true" });
    host.removeAttribute("aria-disabled");
    inner(host).click();
    expect(host.hasAttribute("expanded")).toBe(true);
  });

  it("lets disabled win over aria-disabled (edge case)", () => {
    const host = mountRow({ disabled: "", "aria-disabled": "true" });
    expect(inner(host).disabled).toBe(true);
  });

  it("marks the unavailable state with a cue other than colour", () => {
    const css = host2css();
    expect(css).toMatch(
      /button\[aria-disabled="true"\][^}]*text-decoration[^}]*dotted/,
    );
  });

  it("projects the main and end slots", () => {
    const host = mountRow();
    expect(host.shadowRoot?.querySelector('slot[name="end"]')).not.toBeNull();
  });

  describe("second text", () => {
    it("projects a secondary slot under the main text, drawn quieter", () => {
      const host = mountRow();
      const slot = host.shadowRoot?.querySelector(
        '.main slot[name="secondary"]',
      );
      expect(slot).not.toBeNull();
      const css = host2css();
      expect(css).toMatch(
        /\.secondary\s*{[^}]*color:\s*var\(--wuik-color-text-muted\)/,
      );
      expect(css).toMatch(/\.secondary\s*{[^}]*text-overflow:\s*ellipsis/);
    });

    it("is part of the row's accessible name, as slotted content of the button", () => {
      const host = mountRow();
      const secondary = document.createElement("span");
      secondary.slot = "secondary";
      secondary.textContent = "3 states";
      host.appendChild(secondary);
      const slot = host.shadowRoot?.querySelector(
        'slot[name="secondary"]',
      ) as HTMLSlotElement;
      expect(slot.assignedNodes()[0]).toBe(secondary);
      expect(inner(host).contains(slot)).toBe(true);
    });
  });

  describe("heading-level", () => {
    const wrapper = (host: Element) =>
      host.shadowRoot?.querySelector(".heading") as HTMLElement;

    it("wraps the button in a heading of that level, as the accordion pattern does", () => {
      const host = mountRow({ expandable: "", "heading-level": "3" });
      expect(wrapper(host).getAttribute("role")).toBe("heading");
      expect(wrapper(host).getAttribute("aria-level")).toBe("3");
      expect(wrapper(host).contains(inner(host))).toBe(true);
    });

    it("has no heading without the attribute", () => {
      const host = mountRow({ expandable: "" });
      expect(wrapper(host).hasAttribute("role")).toBe(false);
      expect(wrapper(host).hasAttribute("aria-level")).toBe(false);
    });

    it("follows the attribute when it changes or is removed", () => {
      const host = mountRow({ "heading-level": "2" });
      host.setAttribute("heading-level", "4");
      expect(wrapper(host).getAttribute("aria-level")).toBe("4");
      host.removeAttribute("heading-level");
      expect(wrapper(host).hasAttribute("role")).toBe(false);
    });

    it("is a heading of level 2 when the level is not a number from 1 to 6", () => {
      for (const bad of ["", "0", "7", "x", "2.5"]) {
        const host = mountRow({ "heading-level": bad });
        expect(wrapper(host).getAttribute("role")).toBe("heading");
        expect(wrapper(host).getAttribute("aria-level")).toBe("2");
      }
    });

    it("keeps the disclosure working inside the heading", () => {
      const host = mountRow({ expandable: "", "heading-level": "3" });
      inner(host).click();
      expect(inner(host).getAttribute("aria-expanded")).toBe("true");
    });
  });

  describe("truncate", () => {
    const tooltipOf = (host: Element) =>
      host.shadowRoot?.querySelector("wuik-tooltip") as HTMLElement;
    const main = (host: Element) =>
      host.shadowRoot?.querySelector(".main") as HTMLElement;
    function cut(host: Element, isCut: boolean) {
      Object.defineProperty(main(host), "clientWidth", {
        value: 100,
        configurable: true,
      });
      Object.defineProperty(main(host), "scrollWidth", {
        value: isCut ? 240 : 100,
        configurable: true,
      });
    }
    const tip = (host: Element) =>
      tooltipOf(host).shadowRoot?.querySelector(".tip") as HTMLElement;

    it("has no tooltip, a shadow root of its own to build, until the row is truncate: a plain row costs one shadow root", () => {
      const plain = mountRow();
      expect(tooltipOf(plain)).toBeNull();
      const cutRow = mountRow({ truncate: "" });
      expect(tooltipOf(cutRow)).not.toBeNull();
      expect(
        tooltipOf(cutRow).contains(inner(cutRow)) ||
          cutRow.shadowRoot?.querySelector("wuik-tooltip > button") !== null,
      ).toBe(true);
    });

    it("gets its tooltip when truncate is added later, and the button stays the same one", () => {
      const host = mountRow();
      const button = inner(host);
      host.setAttribute("truncate", "");
      expect(tooltipOf(host)).not.toBeNull();
      expect(inner(host)).toBe(button);
      expect(host.shadowRoot?.querySelector("wuik-tooltip > button")).toBe(
        button,
      );
    });

    it("keeps the main text on one line with an ellipsis", () => {
      const css = host2css();
      expect(css).toMatch(
        /:host\(\[truncate\]\) \.main\s*{[^}]*text-overflow:\s*ellipsis/,
      );
      expect(css).toMatch(
        /:host\(\[truncate\]\) \.main\s*{[^}]*white-space:\s*nowrap/,
      );
    });

    it("shows the whole text in a tooltip when the pointer comes on a row that is cut", () => {
      const host = mountRow({ truncate: "" });
      host.innerHTML = 'A state with a very long name<span slot="end">5</span>';
      cut(host, true);
      host.dispatchEvent(new Event("pointerenter"));
      expect(tooltipOf(host).getAttribute("text")).toBe(
        "A state with a very long name",
      );
      tooltipOf(host).dispatchEvent(new Event("pointerenter"));
      expect(tip(host).hidden).toBe(false);
    });

    it("does the same for the keyboard: the focus on a row that is cut", () => {
      const host = mountRow({ truncate: "" });
      host.innerHTML = "A state with a very long name";
      cut(host, true);
      inner(host).dispatchEvent(
        new FocusEvent("focusin", { bubbles: true, composed: true }),
      );
      expect(tooltipOf(host).getAttribute("text")).toBe(
        "A state with a very long name",
      );
    });

    it("has no tooltip for a row that fits, or that the page has made wider since", () => {
      const host = mountRow({ truncate: "" });
      host.innerHTML = "Short";
      cut(host, true);
      host.dispatchEvent(new Event("pointerenter"));
      expect(tooltipOf(host).getAttribute("text")).toBe("Short");
      cut(host, false);
      host.dispatchEvent(new Event("pointerenter"));
      expect(tooltipOf(host).hasAttribute("text")).toBe(false);
    });

    it("has none without the attribute, even when the text is cut by the app's own CSS", () => {
      const host = mountRow();
      cut(host, true);
      host.dispatchEvent(new Event("pointerenter"));
      expect(tooltipOf(host)).toBeNull();
    });

    it("says the second text too, under the first, and leaves the end slot out", () => {
      const host = mountRow({ truncate: "" });
      host.innerHTML =
        'Standing<span slot="secondary">Played by states 0, 10</span><span slot="end">5</span>';
      cut(host, true);
      host.dispatchEvent(new Event("pointerenter"));
      expect(tooltipOf(host).getAttribute("text")).toBe(
        "Standing\nPlayed by states 0, 10",
      );
    });

    it("shows the tooltip when only the second text is cut", () => {
      const host = mountRow({ truncate: "" });
      host.innerHTML =
        'Standing<span slot="secondary">A second text that is much too long</span>';
      cut(host, false);
      const secondary = host.shadowRoot?.querySelector(
        ".secondary",
      ) as HTMLElement;
      Object.defineProperty(secondary, "clientWidth", {
        value: 100,
        configurable: true,
      });
      Object.defineProperty(secondary, "scrollWidth", {
        value: 260,
        configurable: true,
      });
      host.dispatchEvent(new Event("pointerenter"));
      expect(tooltipOf(host).getAttribute("text")).toBe(
        "Standing\nA second text that is much too long",
      );
    });

    it("keeps its line break in the tooltip", () => {
      const host = mountRow({ truncate: "" });
      const css =
        tooltipOf(host).shadowRoot?.querySelector("style")?.textContent ?? "";
      expect(css).toMatch(/\.tip\s*{[^}]*white-space:\s*pre-line/);
    });

    it("does not read the text twice: it is the button's name already, so the tooltip adds no description", () => {
      const host = mountRow({ truncate: "" });
      expect(tooltipOf(host).hasAttribute("visual-only")).toBe(true);
      expect(inner(host).hasAttribute("aria-description")).toBe(false);
    });

    it("keeps the button as wide as the row", () => {
      expect(host2css()).toMatch(/wuik-tooltip\s*{[^}]*display:\s*block/);
    });
  });
});
