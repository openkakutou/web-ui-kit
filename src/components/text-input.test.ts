import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initI18n } from "../i18n/i18n.ts";
import "../tokens/index.css";
import "./text-input.ts";

function hostStyleText(element: Element): string {
  return element.shadowRoot?.querySelector("style")?.textContent ?? "";
}

function mountTextInput(attributes: Record<string, string> = {}): HTMLElement {
  const el = document.createElement("wuik-text-input");
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  document.body.appendChild(el);
  return el;
}

function nativeInput(el: Element): HTMLInputElement {
  return el.shadowRoot?.querySelector("input") as HTMLInputElement;
}

function labelEl(el: Element): HTMLLabelElement | null {
  return el.shadowRoot?.querySelector("label") ?? null;
}

function errorEl(el: Element): HTMLElement {
  return el.shadowRoot?.querySelector(".error") as HTMLElement;
}

function wrapperEl(el: Element): HTMLElement {
  return el.shadowRoot?.querySelector(".wrapper") as HTMLElement;
}

describe("wuik-text-input", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("mounts with no attributes and renders an empty, non-required, non-invalid field (nominal)", () => {
    const el = mountTextInput();
    const input = nativeInput(el);
    expect(input.value).toBe("");
    expect(input.required).toBe(false);
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
  });

  it("reflects label, placeholder, required, and value attributes onto the native input", () => {
    const el = mountTextInput({
      label: "Name",
      placeholder: "e.g. Ryu",
      required: "",
      value: "Ken",
    });
    const input = nativeInput(el);
    expect(input.placeholder).toBe("e.g. Ryu");
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.value).toBe("Ken");
    const label = labelEl(el) as HTMLLabelElement;
    expect(label.textContent).toContain("Name");
    expect(label.getAttribute("for")).toBe(input.id);
  });

  it("renders a required marker that is hidden from assistive tech (edge case)", () => {
    const el = mountTextInput({ label: "Name", required: "" });
    const marker = el.shadowRoot?.querySelector(
      ".required-marker",
    ) as HTMLElement;
    expect(marker).toBeTruthy();
    expect(marker.getAttribute("aria-hidden")).toBe("true");
  });

  it("hides the label element when no label attribute is given (edge case)", () => {
    const el = mountTextInput();
    const label = labelEl(el) as HTMLLabelElement;
    expect(label.hidden).toBe(true);
  });

  it("does not show the invalid state for a pristine, untouched, empty required field (edge case)", () => {
    const el = mountTextInput({ label: "Name", required: "" });
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
    expect(nativeInput(el).hasAttribute("aria-invalid")).toBe(false);
    expect(errorEl(el).textContent).toBe("");
  });

  it("shows the built-in invalid state once a required field is blurred while empty (error path)", () => {
    const el = mountTextInput({ label: "Name", required: "" });
    const input = nativeInput(el);
    input.dispatchEvent(new Event("blur"));

    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(errorEl(el).textContent?.length).toBeGreaterThan(0);
    expect(input.getAttribute("aria-describedby")).toBe(errorEl(el).id);
  });

  it("clears the built-in invalid state live once the user types a non-blank value (edge case)", () => {
    const el = mountTextInput({ label: "Name", required: "" });
    const input = nativeInput(el);
    input.dispatchEvent(new Event("blur"));
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(true);

    input.value = "Ryu";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("shows an explicit error attribute immediately, even before the field is touched (error path)", () => {
    const el = mountTextInput({
      label: "Name",
      value: "Ryu",
      error: "Name already taken.",
    });
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(true);
    expect(errorEl(el).textContent).toBe("Name already taken.");
  });

  it("prioritizes the explicit error message over the built-in required message", () => {
    const el = mountTextInput({
      label: "Name",
      required: "",
      error: "Server rejected this value.",
    });
    const input = nativeInput(el);
    input.dispatchEvent(new Event("blur"));
    expect(errorEl(el).textContent).toBe("Server rejected this value.");
  });

  it("never shows the invalid state while disabled, even if required and empty (error path)", () => {
    const el = mountTextInput({ label: "Name", required: "", disabled: "" });
    const input = nativeInput(el);
    input.dispatchEvent(new Event("blur"));

    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(errorEl(el).textContent).toBe("");
    expect(input.disabled).toBe(true);
  });

  it("resets the touched state when the value attribute is set externally (edge case)", () => {
    const el = mountTextInput({ label: "Name", required: "" });
    const input = nativeInput(el);
    input.dispatchEvent(new Event("blur"));
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(true);

    el.setAttribute("value", "");
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
  });

  it("fires wuik-input on every keystroke and wuik-change on commit", () => {
    const el = mountTextInput();
    const input = nativeInput(el);
    const inputHandler = vi.fn();
    const changeHandler = vi.fn();
    el.addEventListener("wuik-input", inputHandler);
    el.addEventListener("wuik-change", changeHandler);

    input.value = "R";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.value = "Ryu";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(inputHandler).toHaveBeenCalledTimes(2);
    expect((inputHandler.mock.calls[1][0] as CustomEvent).detail.value).toBe(
      "Ryu",
    );
    expect(changeHandler).not.toHaveBeenCalled();

    input.dispatchEvent(new Event("change", { bubbles: true }));
    expect(changeHandler).toHaveBeenCalledOnce();
    expect((changeHandler.mock.calls[0][0] as CustomEvent).detail.value).toBe(
      "Ryu",
    );
  });

  it("exposes value via a get/set property, reflecting through the value attribute", () => {
    const el = mountTextInput() as HTMLElement & { value: string };
    el.value = "Chun-Li";
    expect(nativeInput(el).value).toBe("Chun-Li");
    expect(el.value).toBe("Chun-Li");
  });

  describe("token-based styling (verified structurally — see decision 006)", () => {
    it("references the danger color token for the invalid border", () => {
      const el = mountTextInput();
      expect(hostStyleText(el)).toContain("--wuik-color-error");
    });

    it("references the focus ring token", () => {
      const el = mountTextInput();
      expect(hostStyleText(el)).toContain("--wuik-color-focus");
    });

    it("never hardcodes a literal color", () => {
      const el = mountTextInput();
      expect(hostStyleText(el)).not.toMatch(/#[0-9a-f]{3,8}/i);
    });

    it("colors the invalid-state message text with the always-accessible text token, not danger (see decision 009)", () => {
      const el = mountTextInput();
      const css = hostStyleText(el);
      const errorRule = css.match(/\.error\s*{[^}]*}/)?.[0] ?? "";
      expect(errorRule).toContain("var(--wuik-color-text)");
      expect(errorRule).not.toContain("var(--wuik-color-error)");
    });

    it("never colors the required marker with the danger token (see decision 024)", () => {
      const el = mountTextInput();
      const css = hostStyleText(el);
      const markerRule = css.match(/\.required-marker\s*{[^}]*}/)?.[0] ?? "";
      expect(markerRule).not.toContain("var(--wuik-color-error)");
    });
  });

  describe("type=number", () => {
    function blur(el: Element): void {
      nativeInput(el).dispatchEvent(new Event("blur"));
    }

    it("renders a native number input and forwards min, max and step", () => {
      const el = mountTextInput({
        type: "number",
        min: "1",
        max: "9",
        step: "2",
      });
      const input = nativeInput(el);
      expect(input.type).toBe("number");
      expect(input.getAttribute("min")).toBe("1");
      expect(input.getAttribute("max")).toBe("9");
      expect(input.getAttribute("step")).toBe("2");
    });

    it("defaults inputmode to numeric for integer or absent step, decimal otherwise", () => {
      expect(
        nativeInput(mountTextInput({ type: "number" })).getAttribute(
          "inputmode",
        ),
      ).toBe("numeric");
      expect(
        nativeInput(mountTextInput({ type: "number", step: "5" })).getAttribute(
          "inputmode",
        ),
      ).toBe("numeric");
      expect(
        nativeInput(
          mountTextInput({ type: "number", step: "0.1" }),
        ).getAttribute("inputmode"),
      ).toBe("decimal");
      expect(
        nativeInput(
          mountTextInput({ type: "number", step: "any" }),
        ).getAttribute("inputmode"),
      ).toBe("decimal");
    });

    it("forwards a consumer inputmode and sets none in text mode", () => {
      expect(
        nativeInput(
          mountTextInput({ type: "number", inputmode: "text" }),
        ).getAttribute("inputmode"),
      ).toBe("text");
      expect(
        nativeInput(mountTextInput({ inputmode: "email" })).getAttribute(
          "inputmode",
        ),
      ).toBe("email");
      expect(nativeInput(mountTextInput()).hasAttribute("inputmode")).toBe(
        false,
      );
    });

    it("falls back to a text input for an unknown type, without min/max/step", () => {
      const el = mountTextInput({ type: "range", min: "1" });
      expect(nativeInput(el).type).toBe("text");
      expect(nativeInput(el).hasAttribute("min")).toBe(false);
    });

    it("shows the invalid state with a range message after blur when out of range", () => {
      const el = mountTextInput({ type: "number", min: "1", max: "9" });
      const input = nativeInput(el);
      input.value = "12";
      input.dispatchEvent(new Event("input"));
      expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
      blur(el);
      expect(wrapperEl(el).classList.contains("is-invalid")).toBe(true);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(errorEl(el).textContent).toBe("Enter a number between 1 and 9.");
      input.value = "5";
      input.dispatchEvent(new Event("input"));
      expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
    });

    it("uses a min-only and a max-only message", () => {
      const lo = mountTextInput({ type: "number", min: "3" });
      nativeInput(lo).value = "1";
      blur(lo);
      expect(errorEl(lo).textContent).toBe("Enter a number of at least 3.");
      const hi = mountTextInput({ type: "number", max: "3" });
      nativeInput(hi).value = "8";
      blur(hi);
      expect(errorEl(hi).textContent).toBe("Enter a number of at most 3.");
    });

    it("keeps an empty non-required number field valid after blur", () => {
      const el = mountTextInput({ type: "number", min: "1" });
      blur(el);
      expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
    });

    it("lets a custom error win over the range message", () => {
      const el = mountTextInput({ type: "number", max: "3", error: "Taken" });
      nativeInput(el).value = "8";
      blur(el);
      expect(errorEl(el).textContent).toBe("Taken");
    });

    it("keeps the typed value when type is switched live", () => {
      const el = mountTextInput();
      nativeInput(el).value = "42";
      el.setAttribute("type", "number");
      expect(nativeInput(el).type).toBe("number");
      expect(nativeInput(el).value).toBe("42");
      el.setAttribute("type", "text");
      expect(nativeInput(el).type).toBe("text");
      expect(nativeInput(el).value).toBe("42");
    });

    it("emits wuik-input with a string value", () => {
      const el = mountTextInput({ type: "number" });
      const handler = vi.fn();
      el.addEventListener("wuik-input", handler);
      nativeInput(el).value = "7";
      nativeInput(el).dispatchEvent(new Event("input"));
      expect(handler.mock.calls[0][0].detail).toEqual({ value: "7" });
    });
  });
  describe("a number in a table cell", () => {
    it("gives the native input the host's aria-label as its name, with no visible label", () => {
      const el = mountTextInput({
        type: "number",
        "aria-label": "Frame 3 duration",
      });
      expect(nativeInput(el).getAttribute("aria-label")).toBe(
        "Frame 3 duration",
      );
      expect(labelEl(el)?.hidden).toBe(true);
      el.setAttribute("aria-label", "Frame 4 duration");
      expect(nativeInput(el).getAttribute("aria-label")).toBe(
        "Frame 4 duration",
      );
      el.removeAttribute("aria-label");
      expect(nativeInput(el).hasAttribute("aria-label")).toBe(false);
    });

    it("keeps the error text out of the layout of a compact field, and reads it out", () => {
      const el = mountTextInput({
        type: "number",
        compact: "",
        required: "",
        "aria-label": "Duration",
      });
      nativeInput(el).dispatchEvent(new Event("blur"));
      const css = hostStyleText(el);
      expect(css).toMatch(
        /:host\(\[compact\]\) \.error\s*{[^}]*position:\s*absolute/,
      );
      expect(errorEl(el).textContent).toBe("This field is required.");
      expect(nativeInput(el).getAttribute("aria-describedby")).toContain(
        errorEl(el).id,
      );
    });

    it("shows the message of a compact field in a bubble under it while the pointer is on it or the focus is in it", () => {
      const css = hostStyleText(mountTextInput({ compact: "" }));
      for (const state of ["hover", "focus-within"]) {
        const rule = css.match(
          new RegExp(
            `:host\\(\\[compact\\]:${state}\\) \\.error[^{]*{([^}]*)}`,
          ),
        );
        expect(rule, state).not.toBeNull();
        expect(rule?.[1]).toContain(
          "background: var(--wuik-color-surface-raised)",
        );
        expect(rule?.[1]).toContain("box-shadow: var(--wuik-shadow-overlay)");
        expect(rule?.[1]).toContain("clip-path: none");
      }
      expect(css).toMatch(/:host\(\[compact\]\)\s*{[^}]*position:\s*relative/);
    });

    describe("the bubble stays inside the window (an 8px gap)", () => {
      const shiftOf = (el: Element) =>
        errorEl(el).style.getPropertyValue("--wuik-error-shift");

      function invalidCompact(): HTMLElement {
        const el = mountTextInput({
          type: "number",
          compact: "",
          required: "",
          "aria-label": "D",
        });
        nativeInput(el).dispatchEvent(new Event("blur"));
        return el;
      }

      function boxAt(el: Element, left: number, right: number) {
        vi.spyOn(errorEl(el), "getBoundingClientRect").mockReturnValue({
          left,
          right,
          top: 0,
          bottom: 20,
          x: left,
          y: 0,
          width: right - left,
          height: 20,
          toJSON() {},
        });
      }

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

      it("shifts back left a bubble that ends beyond the right edge, when the focus comes in", () => {
        const el = invalidCompact();
        boxAt(el, 300, 480);
        el.dispatchEvent(new Event("focusin"));
        expect(shiftOf(el)).toBe("-98px");
      });

      it("shifts right a bubble that starts left of the window, when the pointer comes on", () => {
        const el = invalidCompact();
        boxAt(el, -20, 150);
        el.dispatchEvent(new Event("pointerenter"));
        expect(shiftOf(el)).toBe("28px");
      });

      it("leaves a bubble that fits where it is", () => {
        const el = invalidCompact();
        boxAt(el, 50, 220);
        el.dispatchEvent(new Event("focusin"));
        expect(shiftOf(el)).toBe("0px");
      });

      it("measures again each time, forgetting an earlier shift", () => {
        const el = invalidCompact();
        boxAt(el, 300, 480);
        el.dispatchEvent(new Event("focusin"));
        boxAt(el, 50, 220);
        el.dispatchEvent(new Event("pointerenter"));
        expect(shiftOf(el)).toBe("0px");
      });

      it("does nothing for a field that is not compact or not invalid", () => {
        const plain = mountTextInput({
          type: "number",
          required: "",
          label: "D",
        });
        nativeInput(plain).dispatchEvent(new Event("blur"));
        boxAt(plain, 300, 480);
        plain.dispatchEvent(new Event("focusin"));
        expect(shiftOf(plain)).toBe("");
        const valid = mountTextInput({
          type: "number",
          compact: "",
          value: "3",
          "aria-label": "D",
        });
        boxAt(valid, 300, 480);
        valid.dispatchEvent(new Event("focusin"));
        expect(shiftOf(valid)).toBe("");
      });

      it("applies the shift through the bubble's transform", () => {
        expect(hostStyleText(mountTextInput({ compact: "" }))).toContain(
          "var(--wuik-error-shift, 0px)",
        );
      });
    });

    it("has no title on any field: the message is the bubble, not a second tooltip", () => {
      const variants: Record<string, string>[] = [
        { type: "number", compact: "", required: "", "aria-label": "D" },
        { type: "number", required: "", label: "D" },
      ];
      for (const attributes of variants) {
        const el = mountTextInput(attributes);
        nativeInput(el).dispatchEvent(new Event("blur"));
        expect(nativeInput(el).hasAttribute("title")).toBe(false);
      }
    });

    it("is shorter and narrower than a form field, with no spin buttons", () => {
      const css = hostStyleText(mountTextInput({ compact: "" }));
      expect(css).toMatch(
        /:host\(\[compact\]\) input\s*{[^}]*min-height:\s*1\.5rem/,
      );
      expect(css).toMatch(
        /:host\(\[compact\]\) input\s*{[^}]*padding:\s*0 var\(--wuik-space-2\)/,
      );
      expect(css).toContain("::-webkit-inner-spin-button");
    });
  });

  describe("type=search", () => {
    const clearButton = (el: Element) =>
      el.shadowRoot?.querySelector("button.clear") as HTMLButtonElement;

    it("renders a native search input, which screen readers announce as a search box", () => {
      const el = mountTextInput({ type: "search", label: "Find" });
      expect(nativeInput(el).type).toBe("search");
    });

    it("shows the clear button only while there is text, named in the app's language", () => {
      const el = mountTextInput({ type: "search", label: "Find" });
      expect(clearButton(el).hidden).toBe(true);
      nativeInput(el).value = "walk";
      nativeInput(el).dispatchEvent(new Event("input"));
      expect(clearButton(el).hidden).toBe(false);
      expect(clearButton(el).getAttribute("aria-label")).toBe("Clear search");
    });

    it("shows the clear button for a value given at the start", () => {
      const el = mountTextInput({ type: "search", value: "walk" });
      expect(clearButton(el).hidden).toBe(false);
    });

    it("has no clear button when it is not a search", () => {
      const el = mountTextInput({ label: "Name", value: "Ken" });
      expect(clearButton(el).hidden).toBe(true);
    });

    it("clears the text, puts the focus back in the field and says so with wuik-input and wuik-change", () => {
      const el = mountTextInput({ type: "search", value: "walk" });
      const input = vi.fn();
      const change = vi.fn();
      el.addEventListener("wuik-input", input);
      el.addEventListener("wuik-change", change);
      clearButton(el).click();
      expect(nativeInput(el).value).toBe("");
      expect((el as HTMLInputElement).value).toBe("");
      expect(el.shadowRoot?.activeElement).toBe(nativeInput(el));
      expect(input.mock.calls[0][0].detail).toEqual({ value: "" });
      expect(change.mock.calls[0][0].detail).toEqual({ value: "" });
      expect(clearButton(el).hidden).toBe(true);
    });

    it("clears on Escape when there is text, and keeps Escape for the page when there is none", () => {
      const el = mountTextInput({ type: "search", value: "walk" });
      const escapeKey = () =>
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        });
      const first = escapeKey();
      nativeInput(el).dispatchEvent(first);
      expect(nativeInput(el).value).toBe("");
      expect(first.defaultPrevented).toBe(true);
      const second = escapeKey();
      nativeInput(el).dispatchEvent(second);
      expect(second.defaultPrevented).toBe(false);
    });

    it("does not clear on Escape in a field that is not a search", () => {
      const el = mountTextInput({ value: "Ken" });
      nativeInput(el).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      expect(nativeInput(el).value).toBe("Ken");
    });

    it("hides the clear button of a disabled field", () => {
      const el = mountTextInput({
        type: "search",
        value: "walk",
        disabled: "",
      });
      expect(clearButton(el).hidden).toBe(true);
    });

    it("does not show a number's range message for a search", () => {
      const el = mountTextInput({ type: "search", value: "abc", min: "1" });
      expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
    });

    it("draws a magnifier at the start of a search, out of the accessibility tree, and makes room for it", () => {
      const el = mountTextInput({ type: "search", label: "Find" });
      const icon = el.shadowRoot?.querySelector(".search-icon") as HTMLElement;
      expect(icon.getAttribute("aria-hidden")).toBe("true");
      expect(icon.hidden).toBe(false);
      expect(hostStyleText(el)).toMatch(
        /input\[type="search"\]\s*{[^}]*padding-left:/,
      );
    });

    it("draws the magnifier's handle from the ring outwards at 45 degrees, so it does not read as a Q", () => {
      const el = mountTextInput({ type: "search", label: "Find" });
      const ring = el.shadowRoot?.querySelector(
        ".search-icon circle",
      ) as SVGCircleElement;
      const handle = el.shadowRoot?.querySelector(
        ".search-icon path",
      ) as SVGPathElement;
      const [, x1, y1, x2, y2] = (handle.getAttribute("d") ?? "")
        .match(/M([\d.]+) ?([\d.]+)L([\d.]+) ?([\d.]+)/)
        ?.map(Number) as number[];
      const [cx, cy, r] = ["cx", "cy", "r"].map((name) =>
        Number(ring.getAttribute(name)),
      );
      expect(x2 - (x1 as number)).toBeCloseTo(
        (y2 as number) - (y1 as number),
        5,
      );
      expect(
        Math.hypot(
          (x1 as number) - (cx as number),
          (y1 as number) - (cy as number),
        ),
      ).toBeGreaterThanOrEqual(r as number);
      expect(
        Math.hypot(
          (x2 as number) - (cx as number),
          (y2 as number) - (cy as number),
        ),
      ).toBeGreaterThan((r as number) + 3);
    });

    it("draws no magnifier for a field that is not a search, and follows the type", () => {
      const el = mountTextInput({ label: "Name" });
      const icon = el.shadowRoot?.querySelector(".search-icon") as HTMLElement;
      expect(icon.hidden).toBe(true);
      el.setAttribute("type", "search");
      expect(icon.hidden).toBe(false);
    });

    it("hides the browser's own clear cross, which the field replaces", () => {
      const css = hostStyleText(mountTextInput({ type: "search" }));
      expect(css).toContain("::-webkit-search-cancel-button");
    });
  });
});

// Appended after every English-hardcoded-text test above, and each test
// below calls initI18n itself first — see the equivalent note in
// slider.test.ts/shortcut-panel.test.ts for why that's safe against the
// i18n module's module-scoped active-instance singleton.
describe("wuik-text-input — localization", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows the built-in required message in the active locale, live on a locale switch", async () => {
    const instance = await initI18n({
      namespace: "demo-app",
      resources: { en: {}, fr: {} },
    });
    await instance.changeLanguage("en");

    const el = mountTextInput({ label: "Name", required: "" });
    const input = nativeInput(el);
    input.dispatchEvent(new Event("blur"));

    expect(errorEl(el).textContent).toBe("This field is required.");

    await instance.changeLanguage("fr");

    expect(errorEl(el).textContent).toBe("Ce champ est obligatoire.");
  });

  describe("hint", () => {
    function hintEl(el: Element): HTMLElement {
      return el.shadowRoot?.querySelector(".hint") as HTMLElement;
    }

    function describedByIds(el: Element): string[] {
      return (nativeInput(el).getAttribute("aria-describedby") ?? "")
        .split(" ")
        .filter(Boolean);
    }

    it("shows the hint text and links it to the input with aria-describedby (nominal)", () => {
      const el = mountTextInput({
        label: "Name",
        hint: "Up to 20 characters.",
      });

      expect(hintEl(el).textContent).toBe("Up to 20 characters.");
      expect(hintEl(el).hidden).toBe(false);
      expect(describedByIds(el)).toEqual([hintEl(el).id]);
    });

    it("sets no aria-describedby and hides the hint when there is no hint (edge case)", () => {
      const el = mountTextInput({ label: "Name" });

      expect(hintEl(el).hidden).toBe(true);
      expect(nativeInput(el).hasAttribute("aria-describedby")).toBe(false);
    });

    it("treats a blank hint like no hint (edge case)", () => {
      const el = mountTextInput({ label: "Name", hint: "   " });

      expect(hintEl(el).hidden).toBe(true);
      expect(nativeInput(el).hasAttribute("aria-describedby")).toBe(false);
    });

    it("announces the hint and the error together while invalid, then the hint alone once valid (error path)", () => {
      const el = mountTextInput({
        label: "Name",
        hint: "Up to 20 characters.",
        required: "",
      });
      const input = nativeInput(el);

      input.dispatchEvent(new Event("blur"));
      expect(describedByIds(el)).toEqual([hintEl(el).id, errorEl(el).id]);

      input.value = "Ryu";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      expect(describedByIds(el)).toEqual([hintEl(el).id]);
    });

    it("keeps announcing the error alone when the hint is removed while invalid (edge case)", () => {
      const el = mountTextInput({
        label: "Name",
        hint: "Up to 20 characters.",
        error: "Already taken.",
      });
      el.removeAttribute("hint");

      expect(describedByIds(el)).toEqual([errorEl(el).id]);
    });

    it("updates the hint without overwriting what the user typed (edge case)", () => {
      const el = mountTextInput({ label: "Name", hint: "Old." });
      const input = nativeInput(el);
      input.value = "Ryu";
      el.setAttribute("hint", "New.");

      expect(input.value).toBe("Ryu");
      expect(hintEl(el).textContent).toBe("New.");
    });

    it("never announces a hint on a disabled field's error state (edge case)", () => {
      const el = mountTextInput({
        label: "Name",
        hint: "Up to 20 characters.",
        error: "Already taken.",
        disabled: "",
      });

      expect(describedByIds(el)).toEqual([hintEl(el).id]);
    });
  });

  it("`invalid` outlines the box and marks it invalid, with no message of its own", () => {
    const el = mountTextInput({ label: "Name" });
    el.setAttribute("invalid", "");
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(true);
    const input = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.hasAttribute("aria-describedby")).toBe(false);
    el.removeAttribute("invalid");
    expect(wrapperEl(el).classList.contains("is-invalid")).toBe(false);
  });
});
