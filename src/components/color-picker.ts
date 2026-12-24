/**
 * `<wuik-color-picker>` — a standalone color/palette picker wrapping a
 * native `<input type="color">`, with optional preset swatch buttons from
 * a `palette` attribute. Usable on its own, with no dependency on the
 * layout shell or any other component (backlog item 003).
 *
 * A malformed `value` falls back to black and shows a visible invalid
 * indicator rather than silently substituting a value. Malformed palette
 * entries are dropped individually rather than failing the whole list. See
 * `.vibe/decisions/007-form-input-components-shared-conventions.md`.
 */

import { onLocaleChange, t } from "../i18n/i18n.ts";
import {
  DEFAULT_COLOR,
  normalizeHexColor,
  parsePalette,
} from "./color-picker-color.ts";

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
      flex-direction: column;
      gap: var(--wuik-space-2);
    }

    input[type="color"] {
      width: 2.5rem;
      height: 2rem;
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
      padding: 0;
      background: none;
      cursor: pointer;
    }

    input[type="color"]:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }

    input[type="color"]:disabled {
      cursor: not-allowed;
    }

    .wrapper.is-disabled {
      opacity: 0.5;
      pointer-events: none;
    }

    .swatches {
      display: flex;
      flex-wrap: wrap;
      gap: var(--wuik-space-1);
    }

    .swatch {
      width: 1.5rem;
      height: 1.5rem;
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
      padding: 0;
      cursor: pointer;
    }

    .swatch:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: var(--wuik-focus-ring-offset);
    }

    .wrapper.is-invalid input[type="color"] {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-error);
      outline-offset: var(--wuik-focus-ring-offset);
    }

    .error {
      display: none;
      color: var(--wuik-color-text);
      font-size: var(--wuik-font-size-sm);
    }

    .wrapper.is-invalid .error {
      display: block;
    }
  </style>
  <div class="wrapper">
    <label class="label" hidden></label>
    <input type="color" />
    <div class="swatches"></div>
    <span class="error" role="status"></span>
  </div>
`;

export class WuikColorPickerElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["value", "palette", "disabled", "label", "show-label"];
  }

  readonly #label: HTMLLabelElement;
  readonly #wrapper: HTMLElement;
  readonly #input: HTMLInputElement;
  readonly #swatches: HTMLElement;
  readonly #error: HTMLElement;
  #unsubscribeLocaleChange: (() => void) | undefined;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#label = shadow.querySelector("label.label") as HTMLLabelElement;
    this.#wrapper = shadow.querySelector(".wrapper") as HTMLElement;
    this.#input = shadow.querySelector(
      'input[type="color"]',
    ) as HTMLInputElement;
    this.#swatches = shadow.querySelector(".swatches") as HTMLElement;
    this.#error = shadow.querySelector(".error") as HTMLElement;

    const id = `wuik-color-picker-${nextInstanceId++}`;
    this.#input.id = id;
    this.#label.htmlFor = id;

    this.#input.addEventListener("input", this.#handleInputChange);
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

  get value(): string {
    return this.#input.value;
  }

  set value(next: string) {
    this.setAttribute("value", next);
  }

  /** Gives the focus to the native control, as `focus()` on a native one does (a disabled control keeps it where it is). */
  focus(options?: FocusOptions): void {
    this.#input.focus(options);
  }

  #render(): void {
    const disabled = this.hasAttribute("disabled");
    this.#wrapper.classList.toggle("is-disabled", disabled);
    this.#input.disabled = disabled;

    const { value, invalid } = normalizeHexColor(this.getAttribute("value"));
    this.#input.value = value;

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

    this.#wrapper.classList.toggle("is-invalid", invalid);
    this.#input.setAttribute("aria-invalid", String(invalid));
    this.#error.textContent = invalid
      ? t(
          "forms.colorPickerInvalidValue",
          "Invalid color value — showing {{defaultColor}} instead.",
          { defaultColor: DEFAULT_COLOR },
        )
      : "";

    this.#renderSwatches();
  }

  #renderSwatches(): void {
    const colors = parsePalette(this.getAttribute("palette"));
    this.#swatches.innerHTML = "";
    for (const color of colors) {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "swatch";
      swatch.style.background = color;
      swatch.setAttribute("aria-label", color);
      swatch.addEventListener("click", () => {
        if (this.hasAttribute("disabled")) {
          return;
        }
        this.setAttribute("value", color);
        this.#emitChange(color);
      });
      this.#swatches.appendChild(swatch);
    }
  }

  readonly #handleInputChange = (): void => {
    this.#emitChange(this.#input.value);
  };

  #emitChange(value: string): void {
    this.dispatchEvent(
      new CustomEvent("wuik-change", {
        detail: { value },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

if (!customElements.get("wuik-color-picker")) {
  customElements.define("wuik-color-picker", WuikColorPickerElement);
}
