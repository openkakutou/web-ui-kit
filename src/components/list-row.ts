/**
 * `<wuik-list-row>` — one row of a dense list (StateDef, Animation, Sprite
 * group…): 28 px tall, hover fill, and a selected state shown by a raised
 * fill plus a 2 px left accent bar.
 *
 * A row is a real button. With the boolean `expandable` attribute it is a
 * disclosure: a click toggles `expanded`, which is mirrored as
 * `aria-expanded`, and a bubbling `wuik-toggle` event reports the new state.
 * `selected` sets `aria-current="true"`. The `end` slot holds trailing
 * content (count, badge). `aria-disabled="true"` on the host marks an
 * unavailable row that stays focusable (so its reason can be explained): it
 * ignores activation and is drawn dimmed with a dotted underline. `disabled`
 * wins when both are set. A `secondary` slot holds a second, quieter text
 * under the main one (one line, cut with an ellipsis); it is read as part of
 * the row's name. `heading-level="1"`–`"6"` (another value gives 2) puts the
 * row's button inside a heading of that level, for the header of a group that
 * opens and closes, so assistive technology can list the groups by heading. The expanded content
 * itself stays in the consumer's DOM, next to the row.
 */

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

    button {
      appearance: none;
      display: flex;
      align-items: center;
      gap: var(--wuik-space-3);
      width: 100%;
      min-height: 1.75rem;
      padding: var(--wuik-space-1) var(--wuik-space-3);
      border: none;
      border-radius: var(--wuik-radius-control);
      background: transparent;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      box-sizing: border-box;
      transition: background var(--wuik-motion-fast) var(--wuik-motion-ease);
    }

    button:hover {
      background: var(--wuik-color-surface-raised);
    }

    button[aria-current="true"],
    button[aria-expanded="true"] {
      background: var(--wuik-color-surface-raised);
    }

    button[aria-current="true"] {
      box-shadow: inset 2px 0 0 var(--wuik-color-primary);
    }

    button:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }

    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    button[aria-disabled="true"] {
      opacity: 0.6;
      cursor: not-allowed;
      text-decoration: underline dotted;
      text-underline-offset: 0.2em;
    }

    .chevron {
      display: none;
      width: 0.5rem;
      height: 0.5rem;
      border-right: 2px solid var(--wuik-color-text-muted);
      border-bottom: 2px solid var(--wuik-color-text-muted);
      transform: rotate(-45deg);
      transition: transform var(--wuik-motion-fast) var(--wuik-motion-ease);
      flex: none;
    }

    :host([expandable]) .chevron {
      display: block;
    }

    button[aria-expanded="true"] .chevron {
      transform: rotate(45deg);
    }

    .main {
      flex: 1;
      min-width: 0;
    }

    .secondary {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--wuik-color-text-muted);
      font-size: var(--wuik-font-size-sm);
    }

    .end {
      display: inline-flex;
      align-items: center;
      gap: var(--wuik-space-2);
      color: var(--wuik-color-text-muted);
      font-family: var(--wuik-font-family-mono);
    }
  </style>
  <div class="heading">
    <button type="button">
      <span class="chevron" aria-hidden="true"></span>
      <span class="main">
        <slot></slot>
        <span class="secondary"><slot name="secondary"></slot></span>
      </span>
      <span class="end"><slot name="end"></slot></span>
    </button>
  </div>
`;

export class WuikListRowElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      "selected",
      "expandable",
      "expanded",
      "disabled",
      "aria-disabled",
      "heading-level",
    ];
  }

  readonly #button: HTMLButtonElement;
  readonly #heading: HTMLElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#button = shadow.querySelector("button") as HTMLButtonElement;
    this.#heading = shadow.querySelector(".heading") as HTMLElement;
    this.#button.addEventListener("click", this.#handleClick);
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #render(): void {
    this.#renderHeading();
    this.#button.disabled = this.hasAttribute("disabled");
    if (this.getAttribute("aria-disabled") === "true") {
      this.#button.setAttribute("aria-disabled", "true");
    } else {
      this.#button.removeAttribute("aria-disabled");
    }
    if (this.hasAttribute("selected")) {
      this.#button.setAttribute("aria-current", "true");
    } else {
      this.#button.removeAttribute("aria-current");
    }
    if (this.hasAttribute("expandable")) {
      this.#button.setAttribute(
        "aria-expanded",
        String(this.hasAttribute("expanded")),
      );
    } else {
      this.#button.removeAttribute("aria-expanded");
    }
  }

  /** The button sits inside a heading when `heading-level` is set, as in the accordion pattern (https://www.w3.org/WAI/ARIA/apg/patterns/accordion/). */
  #renderHeading(): void {
    const requested = this.getAttribute("heading-level");
    if (requested === null) {
      this.#heading.removeAttribute("role");
      this.#heading.removeAttribute("aria-level");
      return;
    }
    const level = Number(requested);
    const valid = Number.isInteger(level) && level >= 1 && level <= 6;
    let ariaLevel = "2";
    if (valid) {
      ariaLevel = String(level);
    }
    this.#heading.setAttribute("role", "heading");
    this.#heading.setAttribute("aria-level", ariaLevel);
  }

  readonly #handleClick = (): void => {
    if (
      !this.hasAttribute("expandable") ||
      this.getAttribute("aria-disabled") === "true"
    ) {
      return;
    }
    this.toggleAttribute("expanded");
    this.dispatchEvent(
      new CustomEvent("wuik-toggle", {
        detail: { expanded: this.hasAttribute("expanded") },
        bubbles: true,
        composed: true,
      }),
    );
  };
}

if (!customElements.get("wuik-list-row")) {
  customElements.define("wuik-list-row", WuikListRowElement);
}
