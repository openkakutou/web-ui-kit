/**
 * `<wuik-tag>` — a small label for a file name, a state number or any short
 * token. The slotted content is the text.
 *
 * By default it is plain text. With the boolean `interactive` attribute it
 * is a real native button (Tab, Enter, Space, visible focus ring) and a click
 * reaches the host as a normal `click` event. `disabled` dims it and adds a
 * dotted underline so the state is not shown by colour alone; on an
 * interactive tag it also disables the native button, so it takes no focus
 * and no click.
 */

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: inline-flex;
      font-family: var(--wuik-font-family-mono);
      font-size: var(--wuik-font-size-sm);
    }

    :host([hidden]) {
      display: none;
    }

    .tag {
      display: inline-flex;
      align-items: center;
      min-height: var(--wuik-target-min);
      padding: 0 var(--wuik-space-2);
      box-sizing: border-box;
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
      background: var(--wuik-color-surface-raised);
      color: var(--wuik-color-text);
      font: inherit;
      white-space: nowrap;
    }

    button.tag {
      appearance: none;
      cursor: pointer;
      transition: background var(--wuik-motion-fast) var(--wuik-motion-ease);
    }

    button.tag:hover {
      background: color-mix(in srgb, var(--wuik-color-surface-raised) 85%, var(--wuik-color-text));
    }

    button.tag:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: var(--wuik-focus-ring-offset);
    }

    .tag.is-disabled {
      opacity: 0.5;
      text-decoration: underline dotted;
    }

    button.tag:disabled {
      cursor: not-allowed;
    }
  </style>
  <span class="tag"><slot></slot></span>
`;

export class WuikTagElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["interactive", "disabled"];
  }

  #tag: HTMLElement;
  readonly #slot: HTMLSlotElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#tag = shadow.querySelector(".tag") as HTMLElement;
    this.#slot = shadow.querySelector("slot") as HTMLSlotElement;
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  /** Gives the focus to the native control, as `focus()` on a native one does (a disabled control keeps it where it is). */
  focus(options?: FocusOptions): void {
    this.#tag.focus(options);
  }

  #render(): void {
    const wantedName = this.hasAttribute("interactive") ? "button" : "span";
    if (this.#tag.localName !== wantedName) {
      const replacement = document.createElement(wantedName);
      replacement.className = "tag";
      replacement.append(this.#slot);
      this.#tag.replaceWith(replacement);
      this.#tag = replacement;
    }
    const disabled = this.hasAttribute("disabled");
    this.#tag.classList.toggle("is-disabled", disabled);
    if (this.#tag instanceof HTMLButtonElement) {
      this.#tag.type = "button";
      this.#tag.disabled = disabled;
    }
  }
}

if (!customElements.get("wuik-tag")) {
  customElements.define("wuik-tag", WuikTagElement);
}
