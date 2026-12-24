/**
 * `<wuik-field-pair label="Position" [first="10"] [second="-4"] [first-label="X"]
 * [second-label="Y"] [min] [max] [step] [disabled] [error]>` — two short number
 * boxes on one row, with one name for both: a position (x, y), a range (from,
 * to), a size. Three editors (stage-editor, lifebar-editor, character-editor)
 * built it by hand from two compact text inputs and a group.
 *
 * It is a `role="group"` named by `label`, which is also drawn as text; each
 * box is a compact `<wuik-text-input type="number">` named by its caption
 * (`first-label`, `second-label`, "X" and "Y" by default, drawn beside the box
 * and hidden from assistive technology, which has the group's name and the
 * box's). `min`, `max`, `step` and `disabled` go to both boxes. `error` is the
 * pair's as a whole: both boxes are outlined (their `invalid` attribute), the
 * message is drawn and read once, under the pair, and names the group
 * (`aria-describedby`).
 *
 * Values are the strings of the boxes: the `first` and `second` properties and
 * attributes. The pair sends `wuik-input` as a box is typed in and
 * `wuik-change` when one is left, each with `detail: { first, second }`; the
 * boxes' own events stop here. Without a `label` a warning is logged and no
 * name is made up. The width of a box is `--wuik-field-pair-box-width`.
 */

import "./text-input.ts";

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

    .name {
      display: block;
      margin-bottom: var(--wuik-space-1);
      font-size: var(--wuik-font-size-sm);
    }

    .row {
      display: flex;
      align-items: center;
      gap: var(--wuik-space-2);
    }

    .caption {
      color: var(--wuik-color-text-muted);
      font-size: var(--wuik-font-size-sm);
    }

    .error {
      margin-top: var(--wuik-space-1);
      color: var(--wuik-color-text);
      font-size: var(--wuik-font-size-sm);
    }

    .error[hidden] {
      display: none;
    }

    wuik-text-input {
      width: var(--wuik-field-pair-box-width, 4.5rem);
    }

    .caption + wuik-text-input {
      margin-right: var(--wuik-space-2);
    }
  </style>
  <span class="name"></span>
  <div class="row" role="group">
    <span class="caption" aria-hidden="true"></span>
    <wuik-text-input compact type="number"></wuik-text-input>
    <span class="caption" aria-hidden="true"></span>
    <wuik-text-input compact type="number"></wuik-text-input>
  </div>
  <div class="error" role="status" hidden></div>
`;

const FORWARDED = ["min", "max", "step", "disabled"];

let errorCount = 0;

export class WuikFieldPairElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      "label",
      "first",
      "second",
      "first-label",
      "second-label",
      ...FORWARDED,
      "error",
    ];
  }

  readonly #name: HTMLElement;
  readonly #group: HTMLElement;
  readonly #captions: HTMLElement[];
  readonly #boxes: HTMLElement[];
  readonly #error: HTMLElement;
  #warned = false;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#name = shadow.querySelector(".name") as HTMLElement;
    this.#group = shadow.querySelector('[role="group"]') as HTMLElement;
    this.#captions = [...shadow.querySelectorAll<HTMLElement>(".caption")];
    this.#boxes = [...shadow.querySelectorAll<HTMLElement>("wuik-text-input")];
    this.#error = shadow.querySelector(".error") as HTMLElement;
    this.#error.id = `wuik-field-pair-error-${++errorCount}`;
    for (const name of ["wuik-input", "wuik-change"] as const) {
      shadow.addEventListener(name, (event) => this.#forward(event, name));
    }
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  get first(): string {
    return this.#valueOf(0);
  }

  set first(next: string) {
    this.setAttribute("first", next);
  }

  get second(): string {
    return this.#valueOf(1);
  }

  set second(next: string) {
    this.setAttribute("second", next);
  }

  /** Gives the focus to the first box. */
  focus(options?: FocusOptions): void {
    (this.#boxes[0] as HTMLElement & { focus(o?: FocusOptions): void }).focus(
      options,
    );
  }

  #valueOf(index: number): string {
    return (this.#boxes[index] as HTMLElement & { value: string }).value;
  }

  /** The boxes' own events stop here; the pair says its two values. */
  #forward(event: Event, name: "wuik-input" | "wuik-change"): void {
    event.stopPropagation();
    this.dispatchEvent(
      new CustomEvent(name, {
        detail: { first: this.first, second: this.second },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #render(): void {
    const label = this.getAttribute("label") ?? "";
    this.#name.textContent = label;
    this.#name.hidden = label === "";
    if (label === "") {
      this.#group.removeAttribute("aria-label");
      if (!this.#warned) {
        this.#warned = true;
        console.warn(
          "<wuik-field-pair>: no accessible name — add a label attribute.",
        );
      }
    } else {
      this.#group.setAttribute("aria-label", label);
    }

    const captions = [
      this.getAttribute("first-label") ?? "X",
      this.getAttribute("second-label") ?? "Y",
    ];
    this.#boxes.forEach((box, index) => {
      const caption = captions[index] as string;
      (this.#captions[index] as HTMLElement).textContent = caption;
      box.setAttribute("aria-label", caption);
      for (const name of FORWARDED) {
        const value = this.getAttribute(name);
        if (value === null) {
          box.removeAttribute(name);
        } else {
          box.setAttribute(name, value);
        }
      }
    });
    this.#renderError();
    this.#syncValues();
  }

  /** The message is the pair's, said once; both boxes are outlined while it stands. */
  #renderError(): void {
    const message = this.getAttribute("error") ?? "";
    this.#error.textContent = message;
    this.#error.hidden = message === "";
    for (const box of this.#boxes) {
      box.toggleAttribute("invalid", message !== "");
    }
    if (message === "") {
      this.#group.removeAttribute("aria-describedby");
    } else {
      this.#group.setAttribute("aria-describedby", this.#error.id);
    }
  }

  /** Sets a box's value from the attribute only when the attribute changed, so typing is never overwritten by an unrelated change. */
  #lastAttributes: [string | null, string | null] = [null, null];

  #syncValues(): void {
    const attributes: [string | null, string | null] = [
      this.getAttribute("first"),
      this.getAttribute("second"),
    ];
    attributes.forEach((value, index) => {
      if (value !== this.#lastAttributes[index]) {
        this.#boxes[index]?.setAttribute("value", value ?? "");
      }
    });
    this.#lastAttributes = attributes;
  }
}

if (!customElements.get("wuik-field-pair")) {
  customElements.define("wuik-field-pair", WuikFieldPairElement);
}
