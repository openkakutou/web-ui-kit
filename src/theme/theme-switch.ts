/**
 * `<wuik-theme-switch storage-key="my-app-theme" [compact]>` — a button that
 * switches the page between dark and light and remembers the choice. Its text
 * names the theme it switches to. `storage-key` is the app's own
 * `localStorage` key (without it the choice is not remembered); the app
 * starts the page's theme with `createThemeController(key).start()`.
 *
 * `compact` shows one short word ("Light", "Dark") for a toolbar with no room
 * for the long text, and keeps the full text as the accessible name (WCAG
 * 2.5.3, label in name). Every switch on the page refreshes when any of them,
 * a controller, the locale, or anything else that sets `data-theme` on the
 * root element changes.
 */

import { onLocaleChange, t } from "../i18n/i18n.ts";
import "../components/button.ts";
import {
  type ThemeController,
  createThemeController,
} from "./theme-controller.ts";

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }
  </style>
  <wuik-button variant="secondary"></wuik-button>
`;

export class WuikThemeSwitchElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["storage-key", "compact"];
  }

  readonly #button: HTMLElement;
  #controller: ThemeController = createThemeController();
  #stopTheme: (() => void) | undefined;
  #stopLocale: (() => void) | undefined;
  readonly #themeObserver = new MutationObserver(() => this.#render());

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#button = shadow.querySelector("wuik-button") as HTMLElement;
    this.#button.addEventListener("click", () => this.#controller.toggle());
  }

  connectedCallback(): void {
    this.#controller = createThemeController(
      this.getAttribute("storage-key") ?? undefined,
    );
    this.#stopTheme = this.#controller.onChange(() => this.#render());
    this.#stopLocale = onLocaleChange(() => this.#render());
    // The page's `data-theme` is set by other things too (an inline script
    // before the first paint, an app's own code, a test): follow it.
    this.#themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    this.#render();
  }

  disconnectedCallback(): void {
    this.#themeObserver.disconnect();
    this.#stopTheme?.();
    this.#stopLocale?.();
    this.#stopTheme = undefined;
    this.#stopLocale = undefined;
  }

  attributeChangedCallback(name: string): void {
    if (name === "storage-key" && this.isConnected) {
      this.#controller = createThemeController(
        this.getAttribute("storage-key") ?? undefined,
      );
    }
    this.#render();
  }

  #render(): void {
    let full: string;
    let short: string;
    if (this.#controller.current() === "dark") {
      full = t("theme.switchToLight", "Switch to light mode");
      short = t("theme.light", "Light");
    } else {
      full = t("theme.switchToDark", "Switch to dark mode");
      short = t("theme.dark", "Dark");
    }
    if (this.hasAttribute("compact")) {
      this.#button.textContent = short;
      this.#button.setAttribute("aria-label", full);
    } else {
      this.#button.textContent = full;
      this.#button.removeAttribute("aria-label");
    }
  }
}

if (!customElements.get("wuik-theme-switch")) {
  customElements.define("wuik-theme-switch", WuikThemeSwitchElement);
}
