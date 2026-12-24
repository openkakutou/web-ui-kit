import { afterEach, describe, expect, it, vi } from "vitest";
import "./button.ts";
import "./dialog.ts";
import "./text-input.ts";
import "./tooltip.ts";

/**
 * jsdom does not implement `HTMLDialogElement.prototype.showModal` at all
 * (confirmed: `typeof dialog.showModal === "undefined"`), so every test here
 * exercises the component's own hand-rolled open/close, focus-trap, Esc and
 * backdrop-click logic — the same logic that runs in a real browser as the
 * actual behavior, with native `showModal()`/`close()` layered on top only
 * as a rendering enhancement. See
 * `.vibe/decisions/019-dialog-manual-behavior-over-native-showmodal.md`.
 */

function hostStyleText(element: Element): string {
  return element.shadowRoot?.querySelector("style")?.textContent ?? "";
}

function mountDialog(innerHTML: string): HTMLElement {
  const dialog = document.createElement("wuik-dialog");
  dialog.innerHTML = innerHTML;
  document.body.appendChild(dialog);
  return dialog;
}

function internalDialog(dialog: Element): HTMLDialogElement {
  return dialog.shadowRoot?.querySelector("dialog") as HTMLDialogElement;
}

function closeButton(dialog: Element): HTMLButtonElement {
  return dialog.shadowRoot?.querySelector("button.close") as HTMLButtonElement;
}

const WITH_HEADING_AND_FIELD = `
  <span slot="heading">Preferences</span>
  <input id="field-a" />
  <input id="field-b" />
`;

describe("wuik-dialog", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("opens via showModal(), rendering the internal dialog open (nominal)", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD);
    (dialog as HTMLDialogElement & { showModal(): void }).showModal();

    expect(dialog.hasAttribute("open")).toBe(true);
    expect(internalDialog(dialog).hasAttribute("open")).toBe(true);
  });

  it("closes via close(), removing the open attribute", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void; close(): void };
    dialog.showModal();

    dialog.close();

    expect(dialog.hasAttribute("open")).toBe(false);
    expect(internalDialog(dialog).hasAttribute("open")).toBe(false);
  });

  it("also opens when the open attribute is set directly (attribute/method equivalence)", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD);
    dialog.setAttribute("open", "");
    expect(internalDialog(dialog).hasAttribute("open")).toBe(true);

    dialog.removeAttribute("open");
    expect(internalDialog(dialog).hasAttribute("open")).toBe(false);
  });

  it("carries role=dialog, aria-modal=true, and the text of the slotted heading as its name", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD);
    const inner = internalDialog(dialog);

    expect(inner.getAttribute("role")).toBe("dialog");
    expect(inner.getAttribute("aria-modal")).toBe("true");
    // aria-labelledby cannot name it: the heading is in the page's tree, the
    // dialog in its own shadow tree, and an id does not cross that line.
    expect(inner.getAttribute("aria-label")).toBe("Preferences");
    expect(inner.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("follows the text of the heading when it changes, and trims it", async () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD);
    const heading = dialog.querySelector('[slot="heading"]') as HTMLElement;
    heading.textContent = "  Display preferences ";
    await Promise.resolve();
    expect(internalDialog(dialog).getAttribute("aria-label")).toBe(
      "Display preferences",
    );
  });

  it("warns and has no name when no heading is slotted (error/edge case)", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dialog = mountDialog("<p>No heading here.</p>");

    expect(internalDialog(dialog).hasAttribute("aria-label")).toBe(false);
    expect(internalDialog(dialog).hasAttribute("aria-labelledby")).toBe(false);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("moves focus to the first focusable slotted element on open (nominal)", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    const fieldA = dialog.querySelector("#field-a") as HTMLElement;

    dialog.showModal();

    expect(document.activeElement).toBe(fieldA);
  });

  it("focuses the built-in close button when there is no other focusable content (edge case)", () => {
    const dialog = mountDialog(
      '<span slot="heading">Confirm</span><p>Are you sure?</p>',
    ) as HTMLDialogElement & HTMLElement & { showModal(): void };

    dialog.showModal();

    expect(dialog.shadowRoot?.activeElement).toBe(closeButton(dialog));
  });

  it("traps Tab: wraps from the close button (last) back to the first slotted field", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    const fieldA = dialog.querySelector("#field-a") as HTMLElement;
    dialog.showModal();
    closeButton(dialog).focus();

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
    );

    expect(document.activeElement).toBe(fieldA);
  });

  it("traps Shift+Tab: wraps from the first slotted field to the close button (last)", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    const fieldA = dialog.querySelector("#field-a") as HTMLElement;
    dialog.showModal();
    fieldA.focus();

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        bubbles: true,
      }),
    );

    expect(dialog.shadowRoot?.activeElement).toBe(closeButton(dialog));
  });

  it("closes on Escape and dispatches wuik-close with reason 'escape'", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    dialog.showModal();
    const closeListener = vi.fn();
    dialog.addEventListener("wuik-close", closeListener);

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );

    expect(dialog.hasAttribute("open")).toBe(false);
    expect(closeListener).toHaveBeenCalledTimes(1);
    expect(closeListener.mock.calls[0][0].detail).toEqual({
      reason: "escape",
    });
  });

  it("closes when the built-in close button is clicked, with reason 'close-button'", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    dialog.showModal();
    const closeListener = vi.fn();
    dialog.addEventListener("wuik-close", closeListener);

    closeButton(dialog).click();

    expect(dialog.hasAttribute("open")).toBe(false);
    expect(closeListener.mock.calls[0][0].detail).toEqual({
      reason: "close-button",
    });
  });

  it("closes on a genuine backdrop click (mousedown and click both on the backdrop), with reason 'backdrop'", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    dialog.showModal();
    const inner = internalDialog(dialog);
    const closeListener = vi.fn();
    dialog.addEventListener("wuik-close", closeListener);

    inner.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    inner.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(dialog.hasAttribute("open")).toBe(false);
    expect(closeListener.mock.calls[0][0].detail).toEqual({
      reason: "backdrop",
    });
  });

  it("does not close when a drag starts inside the content and is released on the backdrop (edge case)", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    dialog.showModal();
    const inner = internalDialog(dialog);
    const content = dialog.shadowRoot?.querySelector(".content") as HTMLElement;

    content.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    inner.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("does not close when clicking inside the content itself", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void };
    dialog.showModal();
    const content = dialog.shadowRoot?.querySelector(".content") as HTMLElement;

    content.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    content.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("returns focus to the element that triggered the open, on close", () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void; close(): void };

    dialog.showModal();
    dialog.close();

    expect(document.activeElement).toBe(trigger);
  });

  it("does not throw and leaves focus alone when the trigger was removed before close (error/edge case)", () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void; close(): void };
    dialog.showModal();
    trigger.remove();

    expect(() => dialog.close()).not.toThrow();
  });

  it("is a no-op to call showModal() again while already open (does not reset the stored trigger)", () => {
    const triggerA = document.createElement("button");
    const triggerB = document.createElement("button");
    document.body.append(triggerA, triggerB);
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void; close(): void };

    triggerA.focus();
    dialog.showModal();
    triggerB.focus();
    dialog.showModal();
    dialog.close();

    expect(document.activeElement).toBe(triggerA);
  });

  it("is a no-op to call close() while already closed (no duplicate wuik-close event)", () => {
    const dialog = mountDialog(WITH_HEADING_AND_FIELD) as HTMLDialogElement &
      HTMLElement & { showModal(): void; close(): void };
    const closeListener = vi.fn();
    dialog.addEventListener("wuik-close", closeListener);

    expect(() => dialog.close()).not.toThrow();
    expect(closeListener).not.toHaveBeenCalled();
  });

  describe("token-based styling (no consumer CSS required, verified structurally — see decision 006)", () => {
    it("references the surface, border, text and focus-ring tokens", () => {
      const dialog = mountDialog(WITH_HEADING_AND_FIELD);
      const css = hostStyleText(dialog);
      expect(css).toContain("var(--wuik-color-surface)");
      expect(css).toContain("var(--wuik-color-border)");
      expect(css).toContain("var(--wuik-color-text)");
      expect(css).toContain("var(--wuik-color-focus)");
    });

    it("never hardcodes a literal color, so it follows the active theme automatically", () => {
      const dialog = mountDialog(WITH_HEADING_AND_FIELD);
      const css = hostStyleText(dialog);
      expect(css).not.toMatch(/#[0-9a-f]{3,8}/i);
    });
  });

  describe("heading and close button (verified structurally — see decision 006; the shared axis is measured in a real browser by tests/visual/ux-geometry.spec.ts)", () => {
    const rule = (css: string, selector: string): string => {
      const start = css.indexOf(selector);
      expect(start, `${selector} rule`).toBeGreaterThan(-1);
      return css.slice(start, css.indexOf("}", start));
    };

    it("draws a slotted heading larger and bolder than body text, whatever element the app slotted", () => {
      const css = hostStyleText(mountDialog(WITH_HEADING_AND_FIELD));
      const heading = rule(css, '::slotted([slot="heading"])');
      expect(heading).toContain("font-size: var(--wuik-font-size-lg)");
      expect(heading).toContain("font-weight: var(--wuik-font-weight-bold)");
      expect(heading).toContain("margin: 0");
    });

    it("gives the header the close button's height and centres the heading in it", () => {
      const css = hostStyleText(mountDialog(WITH_HEADING_AND_FIELD));
      const header = rule(css, ".header {");
      const close = rule(css, ".close {");
      expect(header).toContain("align-items: center");
      expect(header).toContain("min-height: var(--wuik-space-7)");
      expect(close).toContain("min-height: var(--wuik-space-7)");
    });

    it("pins the close button to the header row, not above it", () => {
      const css = hostStyleText(mountDialog(WITH_HEADING_AND_FIELD));
      expect(rule(css, ".close {")).toContain("top: var(--wuik-space-4)");
    });
  });

  describe("autofocus", () => {
    const CONFIRM = `
      <span slot="heading">Leave this character?</span>
      <p>Your changes have not been exported.</p>
      <button id="confirm" type="button">Leave</button>
      <button id="cancel" type="button" autofocus>Stay</button>`;

    it("opens with the focus on the descendant that has autofocus, not on the first focusable one", () => {
      const dialog = mountDialog(CONFIRM) as HTMLElement & {
        showModal(): void;
      };
      dialog.showModal();
      expect(document.activeElement).toBe(dialog.querySelector("#cancel"));
    });

    it("focuses the button inside a custom element that has autofocus", () => {
      const dialog = mountDialog(`
        <span slot="heading">Leave?</span>
        <wuik-button id="leave">Leave</wuik-button>
        <wuik-button id="stay" autofocus>Stay</wuik-button>`) as HTMLElement & {
        showModal(): void;
      };
      dialog.showModal();
      const stay = dialog.querySelector("#stay") as HTMLElement;
      expect(document.activeElement).toBe(stay);
      expect(stay.shadowRoot?.activeElement).toBe(
        stay.shadowRoot?.querySelector("button"),
      );
    });

    it("falls back to the first focusable element when the autofocus one is disabled or hidden", () => {
      const dialog = mountDialog(`
        <span slot="heading">Leave?</span>
        <button id="first" type="button">Leave</button>
        <button id="stay" type="button" autofocus disabled>Stay</button>`) as HTMLElement & {
        showModal(): void;
      };
      dialog.showModal();
      expect(document.activeElement).toBe(dialog.querySelector("#first"));

      dialog.removeAttribute("open");
      (dialog.querySelector("#stay") as HTMLButtonElement).disabled = false;
      (dialog.querySelector("#stay") as HTMLElement).hidden = true;
      dialog.showModal();
      expect(document.activeElement).toBe(dialog.querySelector("#first"));
    });

    it("falls back to the first focusable element when the autofocus custom element holds a disabled button", () => {
      const dialog = mountDialog(`
        <span slot="heading">Leave?</span>
        <button id="first" type="button">Leave</button>
        <wuik-button id="stay" autofocus disabled>Stay</wuik-button>`) as HTMLElement & {
        showModal(): void;
      };
      dialog.showModal();
      expect(document.activeElement).toBe(dialog.querySelector("#first"));
    });

    it("focuses it again each time the dialog opens", () => {
      const dialog = mountDialog(CONFIRM) as HTMLElement & {
        showModal(): void;
      };
      dialog.showModal();
      (dialog.querySelector("#confirm") as HTMLElement).focus();
      dialog.removeAttribute("open");
      dialog.showModal();
      expect(document.activeElement).toBe(dialog.querySelector("#cancel"));
    });
  });

  describe("Tab through kit components", () => {
    const FORM = `
      <span slot="heading">Probe</span>
      <wuik-text-input id="kit-input" label="Kit input"></wuik-text-input>
      <input id="native" aria-label="native" />
      <wuik-button id="b1">One</wuik-button>
      <wuik-button id="b2">Two</wuik-button>
      <wuik-button id="bdis" disabled>Disabled</wuik-button>
      <wuik-button id="bhid" hidden>Hidden</wuik-button>
      <wuik-button id="b3">Three</wuik-button>`;

    /** The control that has the focus, down through the shadow roots, as "host-id>tag" or its id. */
    function where(): string {
      let el: Element | null = document.activeElement;
      while (el?.shadowRoot?.activeElement) {
        el = el.shadowRoot.activeElement;
      }
      if (el === null) {
        return "none";
      }
      const root = el.getRootNode();
      if (!(root instanceof ShadowRoot)) {
        return el.id;
      }
      return `${root.host.id}>${el.tagName.toLowerCase()}.${el.className}`;
    }

    const tab = (shiftKey = false) =>
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true }),
      );

    function open(): HTMLElement {
      const dialog = mountDialog(FORM) as HTMLElement & { showModal(): void };
      dialog.id = "probe";
      dialog.showModal();
      return dialog;
    }

    const ROUND = [
      "kit-input>input.",
      "native",
      "b1>button.primary",
      "b2>button.primary",
      "b3>button.primary",
      "probe>button.close",
    ];

    it("opens on the first control in reading order, which is the kit's text input", () => {
      open();
      expect(where()).toBe("kit-input>input.");
    });

    it("goes round every control once with Tab, in reading order, and starts again at the first", () => {
      open();
      const seen = [where()];
      for (let press = 0; press < ROUND.length; press += 1) {
        tab();
        seen.push(where());
      }
      expect(seen).toEqual([...ROUND, ROUND[0]]);
    });

    it("goes round the other way with Shift+Tab, from the first to the close button", () => {
      open();
      const seen = [where()];
      for (let press = 0; press < ROUND.length; press += 1) {
        tab(true);
        seen.push(where());
      }
      expect(seen).toEqual([ROUND[0], ...[...ROUND].reverse()]);
    });

    it("reaches a kit control nested in another custom element's shadow root", () => {
      class Wrapper extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: "open" }).innerHTML =
            '<wuik-button id="nested">Nested</wuik-button>';
        }
      }
      customElements.define("dialog-wrapper", Wrapper);
      const dialog = mountDialog(
        '<span slot="heading">x</span><dialog-wrapper id="w"></dialog-wrapper><input id="after" />',
      ) as HTMLElement & { showModal(): void };
      dialog.showModal();
      const nested = (el: Element | null): Element | null => {
        let current = el;
        while (current?.shadowRoot?.activeElement) {
          current = current.shadowRoot.activeElement;
        }
        return current;
      };
      expect(
        (nested(document.activeElement)?.getRootNode() as ShadowRoot).host.id,
      ).toBe("nested");
      tab();
      expect(document.activeElement?.id).toBe("after");
    });

    it("gives the focus back to what opened the dialog when it closes", () => {
      const opener = document.createElement("button");
      document.body.appendChild(opener);
      opener.focus();
      const dialog = open();
      tab();
      dialog.removeAttribute("open");
      expect(document.activeElement).toBe(opener);
    });
  });

  describe("Escape with a tooltip open inside", () => {
    it("closes the tooltip first and leaves the dialog open, closing it on the next Escape", () => {
      const dialog = mountDialog(
        '<span slot="heading">x</span><wuik-tooltip id="tip" text="Tip"><button id="b" type="button">+</button></wuik-tooltip>',
      ) as HTMLElement & { showModal(): void };
      dialog.showModal();
      const tooltip = dialog.querySelector("#tip") as HTMLElement & {
        open: boolean;
      };
      tooltip.dispatchEvent(new Event("focusin"));
      expect(tooltip.open).toBe(true);

      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      expect(tooltip.open).toBe(false);
      expect(dialog.hasAttribute("open")).toBe(true);

      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      expect(dialog.hasAttribute("open")).toBe(false);
    });
  });

  describe("its close button", () => {
    it("is named Close by default, and by close-label when the app gives one", () => {
      const dialog = mountDialog('<span slot="heading">x</span>');
      expect(closeButton(dialog).getAttribute("aria-label")).toBe("Close");
      dialog.setAttribute("close-label", "Close the preferences");
      expect(closeButton(dialog).getAttribute("aria-label")).toBe(
        "Close the preferences",
      );
      dialog.removeAttribute("close-label");
      expect(closeButton(dialog).getAttribute("aria-label")).toBe("Close");
    });

    it("ignores a blank close-label", () => {
      const dialog = mountDialog('<span slot="heading">x</span>');
      dialog.setAttribute("close-label", "   ");
      expect(closeButton(dialog).getAttribute("aria-label")).toBe("Close");
    });

    it("is a part named close-button, which a test or a stylesheet can reach", () => {
      const dialog = mountDialog('<span slot="heading">x</span>');
      expect(closeButton(dialog).getAttribute("part")).toBe("close-button");
    });
  });

  describe("the host while open", () => {
    it("has a box of its own (the whole window, out of the pointer's way), so a test tool does not report it hidden", () => {
      const css = hostStyleText(mountDialog('<span slot="heading">x</span>'));
      const rule = css.match(/:host\(\[open\]\)\s*{([^}]*)}/);
      expect(rule).not.toBeNull();
      expect(rule?.[1]).toContain("position: fixed");
      expect(rule?.[1]).toContain("inset: 0");
      expect(rule?.[1]).toContain("pointer-events: none");
    });

    it("gives the pointer back to the dialog itself", () => {
      const css = hostStyleText(mountDialog('<span slot="heading">x</span>'));
      expect(css).toMatch(/dialog\s*{[^}]*pointer-events:\s*auto/);
    });
  });
});
