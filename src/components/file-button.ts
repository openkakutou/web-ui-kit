/**
 * `<wuik-file-button>` — a button that opens the browser's file chooser, for
 * a small place (a toolbar, a panel) where a whole `<wuik-file-drop-zone>`
 * does not fit. The slotted content is the label. It wraps a
 * `<wuik-button>` (so it looks, focuses and announces like one) and a hidden
 * native `<input type="file">`.
 *
 * `accept` and `multiple` are handed to the native chooser, and the chosen
 * files are checked against `accept` again with the same rules as the drop
 * zone, because the chooser lets the user pick "all files". The result is the
 * bubbling `wuik-files-selected` event, `detail: { files, rejected }`: with
 * `multiple` absent only the first accepted file is kept; `rejected` lists
 * the files `accept` refused, `files` may then be empty. The native input is
 * cleared after each choice so the same file can be chosen again.
 */

import { matchesAccept } from "./file-drop-zone-accept.ts";
import "./button.ts";

const DEFAULT_VARIANT = "secondary";

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    input[type="file"] {
      display: none;
    }
  </style>
  <wuik-button><slot></slot></wuik-button>
  <input type="file" tabindex="-1" />
`;

export class WuikFileButtonElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["accept", "multiple", "disabled", "variant"];
  }

  readonly #button: HTMLElement;
  readonly #input: HTMLInputElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#button = shadow.querySelector("wuik-button") as HTMLElement;
    this.#input = shadow.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    this.#button.addEventListener("click", () => this.open());
    this.#input.addEventListener("change", this.#handleChange);
  }

  /** Gives the focus to the native control, as `focus()` on a native one does (a disabled control keeps it where it is). */
  focus(options?: FocusOptions): void {
    this.#button.focus(options);
  }

  connectedCallback(): void {
    this.#sync();
  }

  attributeChangedCallback(): void {
    this.#sync();
  }

  /** Opens the native file chooser, as a click on the button does. */
  open(): void {
    if (this.hasAttribute("disabled")) {
      return;
    }
    this.#input.click();
  }

  #sync(): void {
    const accept = this.getAttribute("accept");
    if (accept === null) {
      this.#input.removeAttribute("accept");
    } else {
      this.#input.setAttribute("accept", accept);
    }
    this.#input.multiple = this.hasAttribute("multiple");
    const disabled = this.hasAttribute("disabled");
    this.#input.disabled = disabled;
    this.#button.toggleAttribute("disabled", disabled);
    this.#button.setAttribute(
      "variant",
      this.getAttribute("variant") ?? DEFAULT_VARIANT,
    );
  }

  readonly #handleChange = (): void => {
    const chosen = this.#input.files ? Array.from(this.#input.files) : [];
    this.#input.value = "";
    if (chosen.length === 0) {
      return;
    }
    const accept = this.getAttribute("accept");
    const accepted = chosen.filter((file) => matchesAccept(file, accept));
    const rejected = chosen.filter((file) => !matchesAccept(file, accept));
    const files = this.hasAttribute("multiple")
      ? accepted
      : accepted.slice(0, 1);
    this.dispatchEvent(
      new CustomEvent("wuik-files-selected", {
        detail: { files, rejected },
        bubbles: true,
        composed: true,
      }),
    );
  };
}

if (!customElements.get("wuik-file-button")) {
  customElements.define("wuik-file-button", WuikFileButtonElement);
}
