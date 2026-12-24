/**
 * `<wuik-slider>` — a standalone slider wrapping a native
 * `<input type="range">`. Usable on its own, with no dependency on the
 * layout shell or any other component (backlog item 003).
 *
 * Fires two events, matching native range input semantics: `wuik-input`
 * continuously as the value changes (live preview), and `wuik-change` once
 * when the change is committed. A malformed configuration (non-numeric
 * min/max/step, or min >= max) falls back to sane defaults and shows a
 * visible invalid indicator rather than silently defaulting — a
 * well-formed value merely outside [min, max] is just clamped, like a
 * native range input. `show-label` draws the `label` as text over the slider.
 * The number shown beside the slider can be hidden with
 * `hide-readout` or replaced by a text from the `formatValue` property. See
 * `.vibe/decisions/007-form-input-components-shared-conventions.md`.
 */

import { onLocaleChange, t } from "../i18n/i18n.ts";
import { resolveSliderConfig } from "./slider-config.ts";

let nextInstanceId = 0;

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: block;
      font-family: var(--wuik-font-family-base);
      font-size: var(--wuik-font-size-base);
      color: var(--wuik-color-text);
    }

    :host([hidden]) {
      display: none;
    }

    .label {
      display: block;
      margin-bottom: var(--wuik-space-1);
      font-size: var(--wuik-font-size-sm);
    }

    .label[hidden] {
      display: none;
    }

    .wrapper {
      display: flex;
      align-items: center;
      gap: var(--wuik-space-2);
    }

    input[type="range"] {
      flex: 1;
      accent-color: var(--wuik-color-primary);
    }

    input[type="range"]:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }

    input[type="range"]:disabled {
      cursor: not-allowed;
    }

    .wrapper.is-disabled {
      opacity: 0.5;
      pointer-events: none;
    }

    .readout {
      min-width: 3ch;
      text-align: right;
      color: var(--wuik-color-text-muted);
    }

    .wrapper.is-invalid input[type="range"] {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-error);
      outline-offset: var(--wuik-focus-ring-offset);
    }

    .error {
      display: none;
      color: var(--wuik-color-text);
      font-size: var(--wuik-font-size-sm);
    }

    .wrapper.is-invalid ~ .error {
      display: block;
    }
  </style>
  <label class="label" hidden></label>
  <div class="wrapper">
    <input type="range" />
    <span class="readout"></span>
  </div>
  <span class="error" role="status"></span>
`;

export class WuikSliderElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      "min",
      "max",
      "step",
      "value",
      "disabled",
      "label",
      "show-label",
      "hide-readout",
    ];
  }

  readonly #label: HTMLLabelElement;
  readonly #wrapper: HTMLElement;
  readonly #input: HTMLInputElement;
  readonly #readout: HTMLElement;
  readonly #error: HTMLElement;
  #unsubscribeLocaleChange: (() => void) | undefined;
  #formatValue: ((value: number) => string) | null = null;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#label = shadow.querySelector("label.label") as HTMLLabelElement;
    this.#wrapper = shadow.querySelector(".wrapper") as HTMLElement;
    this.#input = shadow.querySelector(
      'input[type="range"]',
    ) as HTMLInputElement;
    this.#readout = shadow.querySelector(".readout") as HTMLElement;
    this.#error = shadow.querySelector(".error") as HTMLElement;

    const id = `wuik-slider-${nextInstanceId++}`;
    this.#input.id = id;
    this.#label.htmlFor = id;

    this.#input.addEventListener("input", this.#handleInput);
    this.#input.addEventListener("change", this.#handleChange);
  }

  connectedCallback(): void {
    this.#render();
    this.#unsubscribeLocaleChange = onLocaleChange(() => this.#render());
  }

  disconnectedCallback(): void {
    this.#unsubscribeLocaleChange?.();
    this.#unsubscribeLocaleChange = undefined;
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  /** Gives the focus to the native control, as `focus()` on a native one does (a disabled control keeps it where it is). */
  focus(options?: FocusOptions): void {
    this.#input.focus(options);
  }

  get value(): number {
    return Number(this.#input.value);
  }

  set value(next: number) {
    this.setAttribute("value", String(next));
  }

  /**
   * Turns the number into the text shown beside the slider ("Close", "Far")
   * and given to assistive technology as `aria-valuetext`, which the slider
   * pattern asks for when the number alone is not meaningful
   * (https://www.w3.org/WAI/ARIA/apg/patterns/slider/). Events keep the
   * number. `null` goes back to the number.
   */
  get formatValue(): ((value: number) => string) | null {
    return this.#formatValue;
  }

  set formatValue(next: ((value: number) => string) | null) {
    this.#formatValue = next;
    this.#showValue(this.#input.value);
  }

  #showValue(value: string): void {
    const format = this.#formatValue;
    if (format === null) {
      this.#readout.textContent = value;
      this.#input.removeAttribute("aria-valuetext");
      return;
    }
    const text = format(Number(value));
    this.#readout.textContent = text;
    this.#input.setAttribute("aria-valuetext", text);
  }

  #render(): void {
    const config = resolveSliderConfig({
      min: this.getAttribute("min"),
      max: this.getAttribute("max"),
      step: this.getAttribute("step"),
      value: this.getAttribute("value"),
    });

    this.#input.min = String(config.min);
    this.#input.max = String(config.max);
    this.#input.step = String(config.step);
    this.#input.value = String(config.value);
    this.#showValue(String(config.value));
    this.#readout.hidden = this.hasAttribute("hide-readout");

    const label = this.getAttribute("label") ?? "";
    // `show-label` draws the label as text over the control, which it then
    // names; without it the label is the control's `aria-label` only.
    const visible = this.hasAttribute("show-label") && label !== "";
    this.#label.hidden = !visible;
    this.#label.textContent = label;
    if (label !== "" && !visible) {
      this.#input.setAttribute("aria-label", label);
    } else {
      this.#input.removeAttribute("aria-label");
    }

    this.#wrapper.classList.toggle("is-invalid", config.invalid);
    this.#input.setAttribute("aria-invalid", String(config.invalid));
    this.#error.textContent = config.invalid
      ? t(
          "forms.sliderInvalidConfig",
          "Invalid slider configuration — showing default range instead.",
        )
      : "";

    const disabled = this.hasAttribute("disabled");
    this.#wrapper.classList.toggle("is-disabled", disabled);
    this.#input.disabled = disabled;
  }

  readonly #handleInput = (): void => {
    if (this.hasAttribute("disabled")) {
      return;
    }
    this.#showValue(this.#input.value);
    this.dispatchEvent(
      new CustomEvent("wuik-input", {
        detail: { value: Number(this.#input.value) },
        bubbles: true,
        composed: true,
      }),
    );
  };

  readonly #handleChange = (): void => {
    if (this.hasAttribute("disabled")) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent("wuik-change", {
        detail: { value: Number(this.#input.value) },
        bubbles: true,
        composed: true,
      }),
    );
  };
}

if (!customElements.get("wuik-slider")) {
  customElements.define("wuik-slider", WuikSliderElement);
}
