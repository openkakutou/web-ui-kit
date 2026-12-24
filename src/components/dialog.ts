/**
 * `<wuik-dialog>` — a modal dialog/popup built on a real `<dialog>` element
 * (backlog item `016`), so a consuming app has a shared way to build a
 * confirmation, a preferences panel, or any overlay surface without
 * reimplementing one from a positioned `<div>`.
 *
 * The `open` reflected attribute is the single source of truth; `showModal()`
 * / `close()` and the `open` property are equivalent ways to set it — a
 * consumer may use either the native-`<dialog>`-shaped method API or a plain
 * attribute toggle. Every acceptance behavior (focus move on open, Tab trap,
 * Esc-to-close, backdrop-click-to-close, focus-restore on close) is the
 * component's own JS, not left to the browser's native `showModal()` — jsdom
 * (this repo's test environment) does not implement `showModal()` at all, so
 * relying on it alone would leave the component's core contract unverified
 * by the test suite. Native `showModal()`/`close()` are still called when
 * available, purely as a rendering enhancement (real `::backdrop` paint and
 * top-layer stacking in an actual browser) — see
 * `.vibe/decisions/019-dialog-manual-behavior-over-native-showmodal.md`.
 *
 * The built-in close button is last in DOM/tab order (so a dialog's real
 * content is reached before it), visually pinned to its conventional
 * top-right spot via absolute positioning within `.content`, on the same
 * horizontal axis as the heading (the header row is as tall as the button).
 * A slotted `heading` is drawn as a heading (large, bold, no margin) whatever
 * element it is, so an app needs no CSS for it.
 */

import { onLocaleChange, t } from "../i18n/i18n.ts";
import { focusableElementsIn, focusableElementsOf } from "./focusable.ts";

type CloseReason = "escape" | "backdrop" | "close-button" | "api";

/** The control that has the focus, down through the shadow roots (`document.activeElement` is only the outermost host). */
function deepActiveElement(): HTMLElement {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active as HTMLElement;
}

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    /*
     * The dialog itself is in the browser's top layer, so the host would have
     * no box and a test tool (Playwright) would call an open dialog hidden:
     * while open the host covers the window, the pointer going through it.
     */
    :host([open]) {
      position: fixed;
      inset: 0;
      pointer-events: none;
    }

    :host {
      font-family: var(--wuik-font-family-base);
      font-size: var(--wuik-font-size-base);
      line-height: var(--wuik-line-height-base);
    }

    dialog {
      pointer-events: auto;
      background: var(--wuik-color-surface);
      color: var(--wuik-color-text);
      border: var(--wuik-border-width) solid var(--wuik-color-border);
      border-radius: var(--wuik-radius-card);
      box-shadow: var(--wuik-shadow-overlay);
      padding: 0;
      box-sizing: border-box;
    }

    dialog::backdrop {
      background: color-mix(in srgb, var(--wuik-color-text) 50%, transparent);
    }

    .content {
      position: relative;
      padding: var(--wuik-space-4);
    }

    /* As tall as the close button, so the heading and the button share one
       horizontal axis. */
    .header {
      display: flex;
      align-items: center;
      min-height: var(--wuik-space-7);
      padding-right: var(--wuik-space-7);
      margin-bottom: var(--wuik-space-3);
      font-weight: var(--wuik-font-weight-medium);
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
      font-size: var(--wuik-font-size-lg);
      font-weight: var(--wuik-font-weight-bold);
    }

    .body {
      max-height: 70vh;
      overflow-y: auto;
    }

    .close {
      position: absolute;
      top: var(--wuik-space-4);
      right: var(--wuik-space-2);
      min-width: var(--wuik-space-7);
      min-height: var(--wuik-space-7);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: none;
      border: none;
      border-radius: var(--wuik-radius-control);
      color: var(--wuik-color-text-muted);
      font: inherit;
      font-size: var(--wuik-font-size-lg);
      line-height: 1;
      cursor: pointer;
      box-sizing: border-box;
    }

    .close:hover {
      background: var(--wuik-color-border);
    }

    .close:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: var(--wuik-focus-ring-offset);
    }
  </style>
  <dialog>
    <div class="content">
      <div class="header">
        <slot name="heading"></slot>
      </div>
      <div class="body">
        <slot></slot>
      </div>
      <button type="button" class="close" part="close-button"><span aria-hidden="true">&times;</span></button>
    </div>
  </dialog>
`;

export class WuikDialogElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["open", "close-label"];
  }

  readonly #dialog: HTMLDialogElement;
  readonly #headingSlot: HTMLSlotElement;
  readonly #closeButton: HTMLButtonElement;
  #unsubscribeLocaleChange: (() => void) | undefined;
  readonly #headingObserver = new MutationObserver(() => this.#syncName());

  #isOpen = false;
  #triggerElement: HTMLElement | null = null;
  #pendingCloseReason: CloseReason = "api";
  #backdropMouseDown = false;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#dialog = shadow.querySelector("dialog") as HTMLDialogElement;
    this.#headingSlot = shadow.querySelector(
      'slot[name="heading"]',
    ) as HTMLSlotElement;
    this.#closeButton = shadow.querySelector(
      "button.close",
    ) as HTMLButtonElement;

    this.#dialog.setAttribute("role", "dialog");
    this.#dialog.setAttribute("aria-modal", "true");

    this.#headingSlot.addEventListener("slotchange", () => this.#syncName());
    this.#closeButton.addEventListener("click", () =>
      this.#closeInternal("close-button"),
    );
    this.#dialog.addEventListener("mousedown", this.#handleBackdropMouseDown);
    this.#dialog.addEventListener("click", this.#handleBackdropClick);
  }

  connectedCallback(): void {
    this.#syncName();
    this.#syncCloseLabel();
    this.#unsubscribeLocaleChange = onLocaleChange(() =>
      this.#syncCloseLabel(),
    );
  }

  disconnectedCallback(): void {
    this.#unsubscribeLocaleChange?.();
    this.#unsubscribeLocaleChange = undefined;
    if (this.#isOpen) {
      document.removeEventListener("keydown", this.#handleKeydown, true);
    }
  }

  attributeChangedCallback(name: string): void {
    if (name === "close-label") {
      this.#syncCloseLabel();
      return;
    }
    if (name !== "open") {
      return;
    }
    if (this.hasAttribute("open")) {
      this.#handleOpenRequested();
    } else {
      this.#handleCloseRequested();
    }
  }

  get open(): boolean {
    return this.hasAttribute("open");
  }

  set open(value: boolean) {
    if (value) {
      this.showModal();
    } else {
      this.close();
    }
  }

  showModal(): void {
    this.setAttribute("open", "");
  }

  close(): void {
    this.#closeInternal("api");
  }

  #closeInternal(reason: CloseReason): void {
    if (!this.#isOpen) {
      return;
    }
    this.#pendingCloseReason = reason;
    this.removeAttribute("open");
  }

  #handleOpenRequested(): void {
    if (this.#isOpen) {
      return;
    }
    this.#isOpen = true;
    this.#triggerElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (typeof this.#dialog.showModal === "function") {
      try {
        this.#dialog.showModal();
      } catch {
        this.#dialog.setAttribute("open", "");
      }
    } else {
      this.#dialog.setAttribute("open", "");
    }

    document.addEventListener("keydown", this.#handleKeydown, true);
    this.#focusFirst();
  }

  #handleCloseRequested(): void {
    if (!this.#isOpen) {
      return;
    }
    this.#isOpen = false;
    document.removeEventListener("keydown", this.#handleKeydown, true);

    if (typeof this.#dialog.close === "function") {
      try {
        this.#dialog.close();
      } catch {
        this.#dialog.removeAttribute("open");
      }
    } else {
      this.#dialog.removeAttribute("open");
    }

    const trigger = this.#triggerElement;
    this.#triggerElement = null;
    if (trigger?.isConnected) {
      trigger.focus();
    }

    const reason = this.#pendingCloseReason;
    this.#pendingCloseReason = "api";
    this.dispatchEvent(
      new CustomEvent("wuik-close", {
        detail: { reason },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #getFocusableElements(): HTMLElement[] {
    return [...focusableElementsIn(this), this.#closeButton];
  }

  /**
   * Puts the focus on the descendant with the `autofocus` attribute when it
   * can take it, else on the first focusable one. A confirmation sets
   * `autofocus` on its safe choice, as the modal dialog pattern advises
   * (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/: focus the least
   * destructive action when the dialog is a confirmation) and as the HTML
   * dialog focusing steps do for native dialogs. A custom element that holds
   * its own button (`<wuik-button>`) gets the focus on that button.
   */
  #focusFirst(): void {
    const preferred = this.#autofocusTarget();
    if (preferred !== null) {
      preferred.focus();
      return;
    }
    const [first] = this.#getFocusableElements();
    first?.focus();
  }

  #autofocusTarget(): HTMLElement | null {
    const marked = this.querySelector("[autofocus]");
    if (marked === null) {
      return null;
    }
    return focusableElementsOf(marked)[0] ?? null;
  }

  #hasOpenTooltip(): boolean {
    const tooltips = this.querySelectorAll<HTMLElement & { open?: boolean }>(
      "wuik-tooltip",
    );
    return [...tooltips].some((tooltip) => tooltip.open === true);
  }

  readonly #handleKeydown = (event: KeyboardEvent): void => {
    if (!this.#isOpen) {
      return;
    }
    if (event.key === "Escape") {
      if (this.#hasOpenTooltip()) {
        // The tooltip closes itself on this Escape (WCAG 1.4.13): the dialog stays.
        return;
      }
      event.preventDefault();
      this.#closeInternal("escape");
      return;
    }
    if (event.key !== "Tab") {
      return;
    }

    const focusables = this.#getFocusableElements();
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    event.preventDefault();

    const currentIndex = focusables.indexOf(deepActiveElement());
    const direction = event.shiftKey ? -1 : 1;
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : focusables.length - 1
        : (currentIndex + direction + focusables.length) % focusables.length;
    focusables[nextIndex]?.focus();
  };

  readonly #handleBackdropMouseDown = (event: Event): void => {
    this.#backdropMouseDown = event.target === this.#dialog;
  };

  readonly #handleBackdropClick = (event: Event): void => {
    const isBackdropClick =
      this.#backdropMouseDown && event.target === this.#dialog;
    this.#backdropMouseDown = false;
    if (isBackdropClick) {
      this.#closeInternal("backdrop");
    }
  };

  /**
   * Names the dialog with the text of its slotted heading. `aria-labelledby`
   * cannot do it: the heading is in the page's tree, the `<dialog>` in this
   * element's shadow tree, and an id does not cross that line (the dialog
   * showed up unnamed in Chromium's accessibility tree).
   */
  #syncName(): void {
    this.#headingObserver.disconnect();
    const [heading] = this.#headingSlot.assignedElements();
    if (!heading) {
      this.#dialog.removeAttribute("aria-label");
      console.warn(
        '<wuik-dialog>: no heading slotted — add a `slot="heading"` element so the dialog has an accessible name.',
      );
      return;
    }
    this.#dialog.setAttribute("aria-label", (heading.textContent ?? "").trim());
    this.#headingObserver.observe(heading, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  #syncCloseLabel(): void {
    const closeLabel = (this.getAttribute("close-label") ?? "").trim();
    let name = t("dialog.close", "Close");
    if (closeLabel !== "") {
      name = closeLabel;
    }
    this.#closeButton.setAttribute("aria-label", name);
  }
}

if (!customElements.get("wuik-dialog")) {
  customElements.define("wuik-dialog", WuikDialogElement);
}
