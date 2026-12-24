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
});
