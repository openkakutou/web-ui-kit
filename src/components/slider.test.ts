import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initI18n } from "../i18n/i18n.ts";
import "../tokens/index.css";
import "./slider.ts";

function hostStyleText(element: Element): string {
  return element.shadowRoot?.querySelector("style")?.textContent ?? "";
}

function mountSlider(attributes: Record<string, string> = {}): HTMLElement {
  const slider = document.createElement("wuik-slider");
  for (const [name, value] of Object.entries(attributes)) {
    slider.setAttribute(name, value);
  }
  document.body.appendChild(slider);
  return slider;
}

function nativeInput(slider: Element): HTMLInputElement {
  return slider.shadowRoot?.querySelector(
    'input[type="range"]',
  ) as HTMLInputElement;
}

describe("wuik-slider", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("reflects min/max/step/value attributes onto the native range input", () => {
    const slider = mountSlider({ min: "0", max: "50", step: "5", value: "20" });
    const input = nativeInput(slider);
    expect(input.min).toBe("0");
    expect(input.max).toBe("50");
    expect(input.step).toBe("5");
    expect(input.value).toBe("20");
  });

  it("fires wuik-input continuously as the value changes, and wuik-change once on commit", () => {
    const slider = mountSlider({ min: "0", max: "10" });
    const input = nativeInput(slider);
    const inputHandler = vi.fn();
    const changeHandler = vi.fn();
    slider.addEventListener("wuik-input", inputHandler);
    slider.addEventListener("wuik-change", changeHandler);

    input.value = "3";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.value = "7";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(inputHandler).toHaveBeenCalledTimes(2);
    expect((inputHandler.mock.calls[1][0] as CustomEvent).detail.value).toBe(7);
    expect(changeHandler).not.toHaveBeenCalled();

    input.dispatchEvent(new Event("change", { bubbles: true }));

    expect(changeHandler).toHaveBeenCalledOnce();
    expect((changeHandler.mock.calls[0][0] as CustomEvent).detail.value).toBe(
      7,
    );
  });

  it("uses documented defaults when no attributes are set (edge case)", () => {
    const slider = mountSlider();
    const input = nativeInput(slider);
    expect(input.min).toBe("0");
    expect(input.max).toBe("100");
    expect(input.step).toBe("1");
  });

  it("clamps a well-formed out-of-range value without showing an invalid state (edge case)", () => {
    const slider = mountSlider({ min: "0", max: "10", value: "999" });
    const input = nativeInput(slider);
    expect(input.value).toBe("10");
    expect(
      slider.shadowRoot
        ?.querySelector(".wrapper")
        ?.classList.contains("is-invalid"),
    ).toBe(false);
  });

  it("falls back to defaults and shows a visible invalid state when min >= max (error path)", () => {
    const slider = mountSlider({ min: "10", max: "5" });
    const input = nativeInput(slider);
    expect(input.min).toBe("0");
    expect(input.max).toBe("100");
    const wrapper = slider.shadowRoot?.querySelector(".wrapper") as HTMLElement;
    expect(wrapper.classList.contains("is-invalid")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const error = slider.shadowRoot?.querySelector(".error") as HTMLElement;
    expect(error.textContent?.length).toBeGreaterThan(0);
  });

  it("forwards a label attribute to the native input's accessible name", () => {
    const slider = mountSlider({ label: "Brush size" });
    expect(nativeInput(slider).getAttribute("aria-label")).toBe("Brush size");
  });

  it("does not fabricate an accessible name when no label is given (edge case)", () => {
    const slider = mountSlider();
    expect(nativeInput(slider).hasAttribute("aria-label")).toBe(false);
  });

  it("disables the native input and stops emitting events while disabled (error path)", () => {
    const slider = mountSlider({ disabled: "" });
    const input = nativeInput(slider);
    expect(input.disabled).toBe(true);
    const changeHandler = vi.fn();
    slider.addEventListener("wuik-change", changeHandler);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    expect(changeHandler).not.toHaveBeenCalled();
  });

  describe("token-based styling (verified structurally — see decision 006)", () => {
    it("references the danger color token for the invalid state", () => {
      const slider = mountSlider();
      const css = hostStyleText(slider);
      expect(css).toContain("--wuik-color-error");
    });

    it("references the focus ring token", () => {
      const slider = mountSlider();
      const css = hostStyleText(slider);
      expect(css).toContain("--wuik-color-focus");
    });

    it("never hardcodes a literal color", () => {
      const slider = mountSlider();
      const css = hostStyleText(slider);
      expect(css).not.toMatch(/#[0-9a-f]{3,8}/i);
    });

    it("colors the invalid-state message text with the always-accessible text token, not danger (see decision 009)", () => {
      const slider = mountSlider();
      const css = hostStyleText(slider);
      const errorRule = css.match(/\.error\s*{[^}]*}/)?.[0] ?? "";
      expect(errorRule).toContain("var(--wuik-color-text)");
      expect(errorRule).not.toContain("var(--wuik-color-error)");
    });
  });
});

// Appended after every English-hardcoded-text test above, and each test
// below calls initI18n itself first — see the equivalent note in
// shortcut-panel.test.ts for why that's safe against the i18n module's
// module-scoped active-instance singleton.
describe("wuik-slider — readout", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const readout = (slider: Element) =>
    slider.shadowRoot?.querySelector(".readout") as HTMLElement;

  it("shows the number by default", () => {
    const slider = mountSlider({ value: "40" });
    expect(readout(slider).textContent).toBe("40");
    expect(readout(slider).hidden).toBe(false);
  });

  it("hides the readout with hide-readout, the native range still giving the value to screen readers", () => {
    const slider = mountSlider({
      value: "40",
      "hide-readout": "",
      label: "Zoom",
    });
    expect(readout(slider).hidden).toBe(true);
    expect(nativeInput(slider).value).toBe("40");
    slider.removeAttribute("hide-readout");
    expect(readout(slider).hidden).toBe(false);
  });

  it("shows the text the app's formatValue gives, at the start and as the value moves", () => {
    const slider = mountSlider({
      min: "0",
      max: "100",
      value: "10",
    }) as HTMLElement & {
      formatValue: ((value: number) => string) | null;
    };
    slider.formatValue = (value) => (value < 50 ? "Close" : "Far");
    expect(readout(slider).textContent).toBe("Close");
    nativeInput(slider).value = "80";
    nativeInput(slider).dispatchEvent(new Event("input"));
    expect(readout(slider).textContent).toBe("Far");
  });

  it("gives the same text to assistive technology as aria-valuetext, as the slider pattern asks when the number alone is not meaningful", () => {
    const slider = mountSlider({ value: "10" }) as HTMLElement & {
      formatValue: ((value: number) => string) | null;
    };
    slider.formatValue = () => "Close";
    expect(nativeInput(slider).getAttribute("aria-valuetext")).toBe("Close");
    nativeInput(slider).value = "20";
    nativeInput(slider).dispatchEvent(new Event("input"));
    expect(nativeInput(slider).getAttribute("aria-valuetext")).toBe("Close");
  });

  it("goes back to the number, with no aria-valuetext, when formatValue is cleared", () => {
    const slider = mountSlider({ value: "10" }) as HTMLElement & {
      formatValue: ((value: number) => string) | null;
    };
    slider.formatValue = () => "Close";
    slider.formatValue = null;
    expect(readout(slider).textContent).toBe("10");
    expect(nativeInput(slider).hasAttribute("aria-valuetext")).toBe(false);
  });

  it("never sends the formatted text in its events, which keep the number", () => {
    const slider = mountSlider({ value: "10" }) as HTMLElement & {
      formatValue: ((value: number) => string) | null;
    };
    slider.formatValue = () => "Close";
    const handler = vi.fn();
    slider.addEventListener("wuik-input", handler);
    nativeInput(slider).value = "30";
    nativeInput(slider).dispatchEvent(new Event("input"));
    expect(handler.mock.calls[0][0].detail).toEqual({ value: 30 });
  });
});

describe("wuik-slider — localization", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows its invalid-configuration message in the active locale, live on a locale switch", async () => {
    const instance = await initI18n({
      namespace: "demo-app",
      resources: { en: {}, fr: {} },
    });
    await instance.changeLanguage("en");

    const slider = mountSlider({ min: "10", max: "5" });
    const error = () =>
      slider.shadowRoot?.querySelector(".error") as HTMLElement;

    expect(error().textContent).toBe(
      "Invalid slider configuration — showing default range instead.",
    );

    await instance.changeLanguage("fr");

    expect(error().textContent).toBe(
      "Configuration du curseur invalide — affichage de la plage par défaut à la place.",
    );
  });

  describe("show-label", () => {
    const labelEl = (el: Element) =>
      el.shadowRoot?.querySelector("label.label") as HTMLLabelElement;

    it("names the control with a visible text label instead of an aria-label", () => {
      const el = mountSlider({ label: "Distance", "show-label": "" });
      expect(labelEl(el).hidden).toBe(false);
      expect(labelEl(el).textContent).toBe("Distance");
      expect(labelEl(el).htmlFor).toBe(nativeInput(el).id);
      expect(nativeInput(el).id).not.toBe("");
      expect(nativeInput(el).hasAttribute("aria-label")).toBe(false);
    });

    it("keeps the label hidden, as the control's aria-label, without show-label", () => {
      const el = mountSlider({ label: "Distance" });
      expect(labelEl(el).hidden).toBe(true);
      expect(nativeInput(el).getAttribute("aria-label")).toBe("Distance");
    });

    it("follows the attributes as they change", () => {
      const el = mountSlider({ label: "Distance", "show-label": "" });
      el.setAttribute("label", "Other");
      expect(labelEl(el).textContent).toBe("Other");
      el.removeAttribute("show-label");
      expect(labelEl(el).hidden).toBe(true);
      expect(nativeInput(el).getAttribute("aria-label")).toBe("Other");
      el.removeAttribute("label");
      expect(nativeInput(el).hasAttribute("aria-label")).toBe(false);
    });

    it("shows nothing for show-label without a label", () => {
      const el = mountSlider({ "show-label": "" });
      expect(labelEl(el).hidden).toBe(true);
    });
  });
});
