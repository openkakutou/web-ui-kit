/**
 * `<wuik-text-input>` — a standalone text-input/form-field Web Component
 * wrapping a native `<input>` (`type="text"`, or `"number"` via the `type` attribute), with a real visible `<label>`
 * (unlike `wuik-slider`/`wuik-color-picker`, which only forward an
 * `aria-label` since they have no visible text of their own to attach a
 * label to). Usable on its own, with no dependency on the layout shell or
 * any other component (backlog item 024).
 *
 * A required field is never shown as invalid before the user has left it
 * (blurred it) at least once while empty — validating an untouched,
 * freshly-rendered field would paint a brand-new form as already broken.
 * Once touched, the field re-validates live on every keystroke. A
 * consumer-supplied `error` attribute/property always takes priority over
 * the built-in required check, and shows immediately regardless of touched
 * state — the escape hatch for validation this component can't know about
 * on its own (a format check, a server-side rejection). See
 * `type="search"` makes a search field: a clear button shows while there is
 * text (it empties the field, refocuses it and emits `wuik-input` and
 * `wuik-change` with an empty value), and so does Escape; an empty search
 * leaves Escape alone. `compact` makes a short, narrow field for a table's
 * cell (24 px tall, the minimum target size of WCAG 2.2, no spin buttons):
 * the host's `aria-label` then names the native input, since a cell has no
 * room for a visible label, and an error message is read out, and drawn as
 * a bubble under it while the pointer is on the field or the focus is in it.
 * `.vibe/decisions/024-text-input-visible-label-and-blur-validation.md` and
 * the shared `.vibe/decisions/007-form-input-components-shared-conventions.md`
 * invalid-state contract.
 */

import { onLocaleChange, t } from "../i18n/i18n.ts";
import {
  type TextInputValidityReason,
  resolveTextInputValidity,
} from "./text-input-validation.ts";

let nextInstanceId = 0;
/** The least room left between a compact field's message bubble and the edge of the window. */
const BUBBLE_GAP_PX = 8;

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

    .wrapper {
      display: flex;
      flex-direction: column;
      gap: var(--wuik-space-1);
    }

    label {
      font-size: var(--wuik-font-size-sm);
    }

    .required-marker {
      color: var(--wuik-color-text);
    }

    .control {
      position: relative;
      display: flex;
    }

    input {
      flex: 1;
      min-width: 0;
      font: inherit;
      color: var(--wuik-color-text);
      background: var(--wuik-color-bg);
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
      min-height: var(--wuik-control-height);
      padding: 0 var(--wuik-space-3);
      box-sizing: border-box;
    }

    input:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }

    input[type="search"]::-webkit-search-cancel-button {
      display: none;
    }

    input[type="search"] {
      padding-left: calc(var(--wuik-space-3) + 1.25rem);
      padding-right: calc(var(--wuik-control-height) - var(--wuik-space-1));
    }

    /* A magnifier: a ring and a handle leaving it at 45 degrees, drawn as an inline SVG (no font or image to load). */
    .search-icon {
      position: absolute;
      top: 50%;
      left: var(--wuik-space-3);
      width: 0.875rem;
      height: 0.875rem;
      transform: translateY(-50%);
      color: var(--wuik-color-text-muted);
      pointer-events: none;
    }

    .search-icon svg {
      display: block;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.75;
      stroke-linecap: round;
    }

    .search-icon[hidden] {
      display: none;
    }

    .clear {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      width: var(--wuik-control-height);
      padding: 0;
      border: none;
      border-radius: var(--wuik-radius-control);
      background: transparent;
      color: var(--wuik-color-text-muted);
      font: inherit;
      cursor: pointer;
    }

    .clear[hidden] {
      display: none;
    }

    .clear:hover {
      color: var(--wuik-color-text);
    }

    .clear:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }

    input:disabled {
      cursor: not-allowed;
    }

    .wrapper.is-disabled {
      opacity: 0.5;
      pointer-events: none;
    }

    .wrapper.is-invalid input {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-error);
      outline-offset: var(--wuik-focus-ring-offset);
    }

    .hint {
      color: var(--wuik-color-text);
      font-size: var(--wuik-font-size-sm);
    }

    .error {
      display: none;
      color: var(--wuik-color-text);
      font-size: var(--wuik-font-size-sm);
    }

    .wrapper.is-invalid ~ .error {
      display: block;
    }

    :host([compact]) input {
      min-height: 1.5rem;
      padding: 0 var(--wuik-space-2);
    }

    :host([compact]) input[type="number"] {
      appearance: textfield;
    }

    :host([compact]) input::-webkit-inner-spin-button,
    :host([compact]) input::-webkit-outer-spin-button {
      appearance: none;
      margin: 0;
    }

    :host([compact]) {
      position: relative;
    }

    :host([compact]) .error {
      position: absolute;
      top: 100%;
      left: 0;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    /* Read out all the time, drawn only while the pointer is on the field or
       the focus is in it: a cell has no room for the message under it. */
    :host([compact]:hover) .error,
    :host([compact]:focus-within) .error {
      z-index: 1000;
      transform: translateX(var(--wuik-error-shift, 0px));
      width: max-content;
      max-width: 16rem;
      height: auto;
      margin-top: var(--wuik-space-1);
      padding: var(--wuik-space-1) var(--wuik-space-2);
      overflow: visible;
      clip-path: none;
      white-space: normal;
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
      background: var(--wuik-color-surface-raised);
      box-shadow: var(--wuik-shadow-overlay);
    }
  </style>
  <div class="wrapper">
    <label hidden>
      <span class="label-text"></span><span class="required-marker" aria-hidden="true" hidden> *</span>
    </label>
    <div class="control">
      <span class="search-icon" aria-hidden="true" hidden><svg viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5"></circle><path d="M9.9 9.9L14.5 14.5"></path></svg></span>
      <input type="text" />
      <button class="clear" type="button" hidden>✕</button>
    </div>
    <span class="hint" hidden></span>
  </div>
  <span class="error" role="status"></span>
`;

export class WuikTextInputElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      "label",
      "hint",
      "placeholder",
      "required",
      "value",
      "disabled",
      "error",
      "invalid",
      "type",
      "min",
      "max",
      "step",
      "inputmode",
      "compact",
      "aria-label",
    ];
  }

  readonly #wrapper: HTMLElement;
  readonly #label: HTMLLabelElement;
  readonly #labelText: HTMLElement;
  readonly #requiredMarker: HTMLElement;
  readonly #searchIcon: HTMLElement;
  readonly #input: HTMLInputElement;
  readonly #clear: HTMLButtonElement;
  readonly #hint: HTMLElement;
  readonly #error: HTMLElement;
  #touched = false;
  #unsubscribeLocaleChange: (() => void) | undefined;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#wrapper = shadow.querySelector(".wrapper") as HTMLElement;
    this.#label = shadow.querySelector("label") as HTMLLabelElement;
    this.#labelText = shadow.querySelector(".label-text") as HTMLElement;
    this.#requiredMarker = shadow.querySelector(
      ".required-marker",
    ) as HTMLElement;
    this.#searchIcon = shadow.querySelector(".search-icon") as HTMLElement;
    this.#input = shadow.querySelector("input") as HTMLInputElement;
    this.#clear = shadow.querySelector(".clear") as HTMLButtonElement;
    this.#hint = shadow.querySelector(".hint") as HTMLElement;
    this.#error = shadow.querySelector(".error") as HTMLElement;

    const id = `wuik-text-input-${nextInstanceId++}`;
    this.#input.id = id;
    this.#label.htmlFor = id;
    this.#hint.id = `${id}-hint`;
    this.#error.id = `${id}-error`;

    this.#input.addEventListener("input", this.#handleInput);
    this.#input.addEventListener("change", this.#handleChange);
    this.#input.addEventListener("blur", this.#handleBlur);
    this.#input.addEventListener("keydown", this.#handleKeydown);
    this.addEventListener("focusin", this.#keepBubbleInWindow);
    this.addEventListener("pointerenter", this.#keepBubbleInWindow);
    this.#clear.addEventListener("click", this.#handleClear);
  }

  connectedCallback(): void {
    this.#syncValueFromAttribute();
    this.#renderStatic();
    this.#unsubscribeLocaleChange = onLocaleChange(() => this.#renderStatic());
  }

  disconnectedCallback(): void {
    this.#unsubscribeLocaleChange?.();
    this.#unsubscribeLocaleChange = undefined;
  }

  attributeChangedCallback(name: string): void {
    if (name === "value") {
      this.#syncValueFromAttribute();
    }
    this.#renderStatic();
  }

  /** Gives the focus to the native control, as `focus()` on a native one does (a disabled control keeps it where it is). */
  focus(options?: FocusOptions): void {
    this.#input.focus(options);
  }

  get value(): string {
    return this.#input.value;
  }

  set value(next: string) {
    this.setAttribute("value", next);
  }

  /**
   * Applies the `value` attribute to the native input's live value, only
   * ever called on mount or when the `value` attribute itself changes —
   * never from the general attribute-driven render, so an unrelated
   * attribute change (e.g. toggling `disabled`) can never overwrite what
   * the user is actively typing.
   */
  #syncValueFromAttribute(): void {
    this.#input.value = this.getAttribute("value") ?? "";
    this.#touched = false;
    this.#updateValidity();
    this.#syncClearButton();
  }

  /**
   * Renders every attribute-driven aspect of the component except the
   * input's live value (see `#syncValueFromAttribute`) — label text,
   * placeholder, required/disabled state, and (if currently invalid) the
   * error message text, so a locale change can refresh translated text
   * without ever touching what the user has typed.
   */
  #renderStatic(): void {
    const label = this.getAttribute("label") ?? "";
    this.#label.hidden = label === "";
    this.#labelText.textContent = label;

    const hint = this.getAttribute("hint")?.trim() ?? "";
    this.#hint.hidden = hint === "";
    this.#hint.textContent = hint;

    const placeholder = this.getAttribute("placeholder");
    if (placeholder) {
      this.#input.placeholder = placeholder;
    } else {
      this.#input.removeAttribute("placeholder");
    }

    this.#renderNumberAttributes();

    const ariaLabel = this.getAttribute("aria-label");
    if (ariaLabel) {
      this.#input.setAttribute("aria-label", ariaLabel);
    } else {
      this.#input.removeAttribute("aria-label");
    }

    const required = this.hasAttribute("required");
    this.#input.required = required;
    if (required) {
      this.#input.setAttribute("aria-required", "true");
    } else {
      this.#input.removeAttribute("aria-required");
    }
    this.#requiredMarker.hidden = !required;

    const disabled = this.hasAttribute("disabled");
    this.#wrapper.classList.toggle("is-disabled", disabled);
    this.#input.disabled = disabled;

    this.#updateValidity();
    this.#syncClearButton();
  }

  get #isNumber(): boolean {
    return this.getAttribute("type") === "number";
  }

  get #isSearch(): boolean {
    return this.getAttribute("type") === "search";
  }

  /** The clear button shows only on an enabled search field that has text. */
  #syncClearButton(): void {
    const showing =
      this.#isSearch &&
      !this.hasAttribute("disabled") &&
      this.#input.value !== "";
    this.#clear.hidden = !showing;
    this.#clear.setAttribute(
      "aria-label",
      t("forms.textInputClearSearch", "Clear search"),
    );
  }

  #bound(name: "min" | "max"): number | null {
    const raw = this.getAttribute(name);
    if (raw === null || raw.trim() === "") {
      return null;
    }
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  /**
   * Applies `type` (`number`, anything else falls back to `text`) and the
   * number-only `min`/`max`/`step` to the native input, plus `inputmode`:
   * the consumer's value if set, else in number mode `numeric` for an
   * absent or positive-integer step and `decimal` otherwise.
   */
  #renderNumberAttributes(): void {
    const isNumber = this.#isNumber;
    let nativeType = "text";
    if (isNumber) {
      nativeType = "number";
    } else if (this.#isSearch) {
      nativeType = "search";
    }
    this.#input.type = nativeType;
    this.#searchIcon.hidden = !this.#isSearch;
    for (const name of ["min", "max", "step"]) {
      const value = this.getAttribute(name);
      if (isNumber && value !== null) {
        this.#input.setAttribute(name, value);
      } else {
        this.#input.removeAttribute(name);
      }
    }

    let inputMode = this.getAttribute("inputmode");
    if (!inputMode && isNumber) {
      const step = this.getAttribute("step");
      inputMode =
        step === null || /^[1-9]\d*$/.test(step.trim()) ? "numeric" : "decimal";
    }
    if (inputMode) {
      this.#input.setAttribute("inputmode", inputMode);
    } else {
      this.#input.removeAttribute("inputmode");
    }
  }

  /**
   * Toggles the invalid state in place (class, `aria-invalid`,
   * `aria-describedby`, and the error message text) without rebuilding any
   * DOM node — so it is always safe to call from an `input`/`blur` handler
   * mid-interaction. A disabled field never shows as invalid, whatever the
   * underlying value: it can't currently be fixed by the user, and an
   * alarming red state would be misleading rather than helpful.
   */
  #updateValidity(): void {
    if (this.hasAttribute("disabled")) {
      this.#applyValidity({ invalid: false, reason: null });
      return;
    }

    if (this.hasAttribute("invalid")) {
      this.#applyValidity({ invalid: true, reason: null });
      return;
    }

    const validity = resolveTextInputValidity({
      required: this.hasAttribute("required"),
      value: this.#input.value,
      error: this.getAttribute("error"),
      touched: this.#touched,
      type: this.#isNumber ? "number" : "text",
      min: this.#bound("min"),
      max: this.#bound("max"),
    });
    this.#applyValidity(validity);
  }

  #applyValidity(validity: {
    invalid: boolean;
    reason: TextInputValidityReason;
  }): void {
    this.#wrapper.classList.toggle("is-invalid", validity.invalid);
    const describedBy = this.#hint.hidden ? [] : [this.#hint.id];
    const message = this.#messageFor(validity.reason);
    if (validity.invalid) {
      this.#input.setAttribute("aria-invalid", "true");
      if (message !== "") {
        describedBy.push(this.#error.id);
      }
    } else {
      this.#input.removeAttribute("aria-invalid");
    }
    if (describedBy.length > 0) {
      this.#input.setAttribute("aria-describedby", describedBy.join(" "));
    } else {
      this.#input.removeAttribute("aria-describedby");
    }
    this.#error.textContent = message;
  }

  #messageFor(reason: TextInputValidityReason): string {
    if (reason === "custom") {
      return this.getAttribute("error") ?? "";
    }
    if (reason === "required") {
      return t("forms.textInputRequired", "This field is required.");
    }
    if (reason === "range") {
      return this.#rangeMessage();
    }
    return "";
  }

  #rangeMessage(): string {
    const min = this.#bound("min");
    const max = this.#bound("max");
    if (min !== null && max !== null) {
      return t(
        "forms.textInputRange",
        "Enter a number between {{min}} and {{max}}.",
        {
          min: String(min),
          max: String(max),
        },
      );
    }
    if (min !== null) {
      return t("forms.textInputMin", "Enter a number of at least {{min}}.", {
        min: String(min),
      });
    }
    if (max !== null) {
      return t("forms.textInputMax", "Enter a number of at most {{max}}.", {
        max: String(max),
      });
    }
    return t("forms.textInputNotNumber", "Enter a valid number.");
  }

  readonly #handleInput = (): void => {
    if (this.hasAttribute("disabled")) {
      return;
    }
    if (this.#touched) {
      this.#updateValidity();
    }
    this.#syncClearButton();
    this.dispatchEvent(
      new CustomEvent("wuik-input", {
        detail: { value: this.#input.value },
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
        detail: { value: this.#input.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  /**
   * A compact field's message is a bubble under it, and a cell near the right
   * of a table (or a narrow screen) would push it out of the window: it is
   * shifted back in, an 8px gap, measured each time the focus or the pointer
   * comes in.
   */
  readonly #keepBubbleInWindow = (): void => {
    if (
      !this.hasAttribute("compact") ||
      !this.#wrapper.classList.contains("is-invalid")
    ) {
      return;
    }
    this.#error.style.setProperty("--wuik-error-shift", "0px");
    const rect = this.#error.getBoundingClientRect();
    const rightLimit = document.documentElement.clientWidth - BUBBLE_GAP_PX;
    let shift = 0;
    if (rect.left < BUBBLE_GAP_PX) {
      shift = BUBBLE_GAP_PX - rect.left;
    } else if (rect.right > rightLimit) {
      shift = rightLimit - rect.right;
    }
    this.#error.style.setProperty("--wuik-error-shift", `${shift}px`);
  };

  readonly #clearText = (): void => {
    this.#input.value = "";
    this.#syncClearButton();
    this.#input.focus();
    this.dispatchEvent(
      new CustomEvent("wuik-input", {
        detail: { value: "" },
        bubbles: true,
        composed: true,
      }),
    );
    this.dispatchEvent(
      new CustomEvent("wuik-change", {
        detail: { value: "" },
        bubbles: true,
        composed: true,
      }),
    );
  };

  readonly #handleClear = (): void => {
    this.#clearText();
  };

  /** Escape clears a search that has text; an empty one leaves Escape to the page (a dialog it is in). */
  readonly #handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.#isSearch) {
      return;
    }
    if (this.#input.value === "" || this.hasAttribute("disabled")) {
      return;
    }
    event.preventDefault();
    this.#clearText();
  };

  readonly #handleBlur = (): void => {
    if (this.hasAttribute("disabled")) {
      return;
    }
    this.#touched = true;
    this.#updateValidity();
  };
}

if (!customElements.get("wuik-text-input")) {
  customElements.define("wuik-text-input", WuikTextInputElement);
}
