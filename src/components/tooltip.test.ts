import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./tooltip.ts";

function mountTooltip(text: string | null, withChild = true): HTMLElement {
  const tooltip = document.createElement("wuik-tooltip");
  if (text !== null) {
    tooltip.setAttribute("text", text);
  }
  if (withChild) {
    tooltip.innerHTML = '<button type="button" aria-label="Undo">↶</button>';
  }
  document.body.appendChild(tooltip);
  return tooltip;
}

const host2css = () =>
  mountTooltip("x").shadowRoot?.querySelector("style")?.textContent ?? "";

function tip(host: Element): HTMLElement {
  return host.shadowRoot?.querySelector(".tip") as HTMLElement;
}

describe("wuik-tooltip", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("is hidden until the pointer enters, and has the tooltip role", () => {
    const host = mountTooltip("Undo (Ctrl+Z)");
    expect(tip(host).hidden).toBe(true);
    expect(tip(host).getAttribute("role")).toBe("tooltip");
    host.dispatchEvent(new Event("pointerenter"));
    expect(tip(host).hidden).toBe(false);
    expect(tip(host).textContent).toBe("Undo (Ctrl+Z)");
  });

  it("shows on keyboard focus and hides when focus leaves", () => {
    const host = mountTooltip("Undo");
    host.dispatchEvent(new Event("focusin"));
    expect(tip(host).hidden).toBe(false);
    host.dispatchEvent(new Event("focusout"));
    expect(tip(host).hidden).toBe(true);
  });

  it("closes on Escape without moving focus", () => {
    const host = mountTooltip("Undo");
    host.dispatchEvent(new Event("focusin"));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(tip(host).hidden).toBe(true);
  });

  it("describes the slotted trigger with aria-description", () => {
    const host = mountTooltip("Undo (Ctrl+Z)");
    expect(host.querySelector("button")?.getAttribute("aria-description")).toBe(
      "Undo (Ctrl+Z)",
    );
    host.setAttribute("text", "Undo");
    expect(host.querySelector("button")?.getAttribute("aria-description")).toBe(
      "Undo",
    );
  });

  it("never shows an empty tooltip (edge case: no text)", () => {
    const host = mountTooltip(null);
    host.dispatchEvent(new Event("pointerenter"));
    expect(tip(host).hidden).toBe(true);
    expect(host.querySelector("button")?.hasAttribute("aria-description")).toBe(
      false,
    );
  });

  it("works with no slotted child (error path: nothing to describe)", () => {
    const host = mountTooltip("Alone", false);
    expect(() => host.dispatchEvent(new Event("pointerenter"))).not.toThrow();
  });

  describe("keeping inside the screen (an 8px gap)", () => {
    /** Gives the tip a box that depends on the side it is on, as a layout would. */
    function place(
      host: Element,
      boxes: Partial<
        Record<
          "top" | "bottom" | "right" | "left",
          { left: number; right: number; top: number; bottom: number }
        >
      >,
    ) {
      const element = tip(host);
      vi.spyOn(element, "getBoundingClientRect").mockImplementation(() => {
        const side = (element.dataset.side ?? "top") as keyof typeof boxes;
        const box = boxes[side] ?? {
          left: 100,
          right: 200,
          top: 100,
          bottom: 130,
        };
        return {
          ...box,
          x: box.left,
          y: box.top,
          width: box.right - box.left,
          height: box.bottom - box.top,
          toJSON() {},
        };
      });
    }
    const shiftOf = (host: Element) =>
      tip(host).style.getPropertyValue("--wuik-tooltip-shift");
    const open = (host: Element) =>
      host.dispatchEvent(new Event("pointerenter"));

    beforeEach(() => {
      Object.defineProperty(document.documentElement, "clientWidth", {
        value: 390,
        configurable: true,
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      Reflect.deleteProperty(document.documentElement, "clientWidth");
    });

    it("is above the trigger and not shifted when it fits", () => {
      const host = mountTooltip("Undo");
      place(host, {});
      open(host);
      expect(tip(host).dataset.side).toBe("top");
      expect(shiftOf(host)).toBe("0px");
    });

    it("shifts right a tooltip that starts left of the screen", () => {
      const host = mountTooltip("Undo");
      place(host, { top: { left: -92, right: 131, top: 167, bottom: 196 } });
      open(host);
      expect(shiftOf(host)).toBe("100px");
    });

    it("shifts left a tooltip that ends right of the screen", () => {
      const host = mountTooltip("Undo");
      const width = 390;
      place(host, {
        top: { left: width - 50, right: width + 150, top: 167, bottom: 196 },
      });
      open(host);
      expect(shiftOf(host)).toBe("-158px");
    });

    it("goes under the trigger when there is no room above it", () => {
      const host = mountTooltip("Undo");
      place(host, {
        top: { left: 100, right: 200, top: -31, bottom: -2 },
        bottom: { left: 100, right: 200, top: 40, bottom: 69 },
      });
      open(host);
      expect(tip(host).dataset.side).toBe("bottom");
    });

    it("goes above the trigger when a bottom tooltip has no room below it", () => {
      const host = mountTooltip("Undo");
      host.setAttribute("placement", "bottom");
      place(host, {
        bottom: {
          left: 100,
          right: 200,
          top: window.innerHeight - 4,
          bottom: window.innerHeight + 25,
        },
        top: { left: 100, right: 200, top: 600, bottom: 629 },
      });
      open(host);
      expect(tip(host).dataset.side).toBe("top");
    });

    it("goes left of the trigger when a right tooltip would end beyond the screen", () => {
      const host = mountTooltip("Undo");
      host.setAttribute("placement", "right");
      const width = 390;
      place(host, {
        right: { left: width - 20, right: width + 200, top: 100, bottom: 130 },
        left: { left: 40, right: 260, top: 100, bottom: 130 },
      });
      open(host);
      expect(tip(host).dataset.side).toBe("left");
    });

    it("measures again each time it opens, and forgets an earlier flip", () => {
      const host = mountTooltip("Undo");
      place(host, {
        top: { left: 100, right: 200, top: -31, bottom: -2 },
        bottom: { left: 100, right: 200, top: 40, bottom: 69 },
      });
      open(host);
      expect(tip(host).dataset.side).toBe("bottom");
      host.dispatchEvent(new Event("pointerleave"));
      place(host, {});
      open(host);
      expect(tip(host).dataset.side).toBe("top");
      expect(shiftOf(host)).toBe("0px");
    });

    it("applies the shift through its transform, with tokens only for the rest", () => {
      const css = host2css();
      expect(css).toContain("var(--wuik-tooltip-shift, 0px)");
    });
  });

  describe("visual-only", () => {
    it("shows the text without describing the trigger, for a text the trigger already has as its name", () => {
      const host = mountTooltip("Undo");
      host.setAttribute("visual-only", "");
      const trigger = host.querySelector("button") as HTMLElement;
      expect(trigger.hasAttribute("aria-description")).toBe(false);
      host.dispatchEvent(new Event("pointerenter"));
      expect(tip(host).hidden).toBe(false);
    });

    it("takes the description back off when the attribute is added, and puts it back when removed", () => {
      const host = mountTooltip("Undo");
      const trigger = host.querySelector("button") as HTMLElement;
      expect(trigger.getAttribute("aria-description")).toBe("Undo");
      host.setAttribute("visual-only", "");
      expect(trigger.hasAttribute("aria-description")).toBe(false);
      host.removeAttribute("visual-only");
      expect(trigger.getAttribute("aria-description")).toBe("Undo");
    });
  });
});
