/**
 * `<wuik-tooltip text="…">` — a short text label for the element it wraps
 * (typically an icon-only button). Shown on hover and on keyboard focus,
 * dismissible with Escape, and kept open while the pointer is over the
 * tooltip itself (WCAG 1.4.13).
 *
 * The tooltip stays inside the screen: it goes to the other side of its
 * trigger when there is no room, and is shifted sideways back in near an edge.
 *
 * The first slotted element also receives `aria-description` with the same
 * text (not with `visual-only`, for a text the trigger already has as its
 * name, such as the whole text of a row that is cut): an `aria-describedby` reference cannot cross the shadow boundary, so
 * the description is set directly on the light-DOM trigger.
 */

let nextTooltipId = 0;
/** The least room left between a tooltip and the edge of the screen. */
const VIEWPORT_GAP_PX = 8;

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: inline-block;
      position: relative;
      font-family: var(--wuik-font-family-base);
    }

    :host([hidden]) {
      display: none;
    }

    .tip {
      position: absolute;
      z-index: 1000;
      max-width: 16rem;
      width: max-content;
      padding: var(--wuik-space-1) var(--wuik-space-2);
      border-radius: var(--wuik-radius-control);
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      background: var(--wuik-color-surface-raised);
      color: var(--wuik-color-text);
      font-size: var(--wuik-font-size-sm);
      line-height: var(--wuik-line-height-base);
      box-shadow: var(--wuik-shadow-overlay);
      pointer-events: auto;
      /* A line break in the text stays one (a row's second text goes under its first). */
      white-space: pre-line;
    }

    .tip[data-side="top"],
    .tip[data-side="bottom"] {
      left: 50%;
      transform: translateX(calc(-50% + var(--wuik-tooltip-shift, 0px)));
    }

    .tip[data-side="top"] {
      bottom: calc(100% + var(--wuik-space-1));
    }

    .tip[data-side="bottom"] {
      top: calc(100% + var(--wuik-space-1));
    }

    .tip[data-side="right"],
    .tip[data-side="left"] {
      top: 50%;
      transform: translateY(-50%);
    }

    .tip[data-side="right"] {
      left: calc(100% + var(--wuik-space-1));
    }

    .tip[data-side="left"] {
      right: calc(100% + var(--wuik-space-1));
    }

    .tip[hidden] {
      display: none;
    }
  </style>
  <slot></slot>
  <span class="tip" role="tooltip" data-side="top" hidden></span>
`;

export class WuikTooltipElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["text", "visual-only"];
  }

  readonly #slot: HTMLSlotElement;
  readonly #tip: HTMLElement;
  #described: Element | undefined;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#slot = shadow.querySelector("slot") as HTMLSlotElement;
    this.#tip = shadow.querySelector(".tip") as HTMLElement;
    this.#tip.id = `wuik-tooltip-${nextTooltipId++}`;
    this.#slot.addEventListener("slotchange", () => this.#syncDescription());
    this.addEventListener("pointerenter", this.#show);
    this.addEventListener("pointerleave", this.#hide);
    this.addEventListener("focusin", this.#show);
    this.addEventListener("focusout", this.#hide);
  }

  connectedCallback(): void {
    this.#syncText();
    this.#syncDescription();
  }

  disconnectedCallback(): void {
    document.removeEventListener("keydown", this.#handleKeydown);
  }

  attributeChangedCallback(): void {
    this.#syncText();
    this.#syncDescription();
  }

  get open(): boolean {
    return !this.#tip.hidden;
  }

  #text(): string {
    return this.getAttribute("text") ?? "";
  }

  #syncText(): void {
    this.#tip.textContent = this.#text();
  }

  #syncDescription(): void {
    const target = this.#slot.assignedElements()[0];
    if (this.#described && this.#described !== target) {
      this.#described.removeAttribute("aria-description");
    }
    this.#described = target;
    if (!target) {
      return;
    }
    if (this.#text() && !this.hasAttribute("visual-only")) {
      target.setAttribute("aria-description", this.#text());
    } else {
      target.removeAttribute("aria-description");
    }
  }

  /** The side `placement` asks for: `bottom` or `right`, else above. */
  #preferredSide(): "top" | "bottom" | "right" {
    const placement = this.getAttribute("placement");
    if (placement === "bottom" || placement === "right") {
      return placement;
    }
    return "top";
  }

  /**
   * Keeps the tip inside the screen (an 8px gap), measured each time it
   * opens: above goes below when there is no room above, below goes above,
   * right goes left, and a tip centred on its trigger is shifted sideways
   * back in (a trigger near the edge of a narrow screen).
   */
  #keepInViewport(): void {
    const tip = this.#tip;
    const preferred = this.#preferredSide();
    tip.dataset.side = preferred;
    tip.style.setProperty("--wuik-tooltip-shift", "0px");
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    let rect = tip.getBoundingClientRect();
    if (preferred === "top" && rect.top < VIEWPORT_GAP_PX) {
      tip.dataset.side = "bottom";
    } else if (
      preferred === "bottom" &&
      rect.bottom > viewportHeight - VIEWPORT_GAP_PX
    ) {
      tip.dataset.side = "top";
    } else if (
      preferred === "right" &&
      rect.right > viewportWidth - VIEWPORT_GAP_PX
    ) {
      tip.dataset.side = "left";
    }
    rect = tip.getBoundingClientRect();
    if (tip.dataset.side === "right" || tip.dataset.side === "left") {
      return;
    }
    let shift = 0;
    if (rect.left < VIEWPORT_GAP_PX) {
      shift = VIEWPORT_GAP_PX - rect.left;
    } else if (rect.right > viewportWidth - VIEWPORT_GAP_PX) {
      shift = viewportWidth - VIEWPORT_GAP_PX - rect.right;
    }
    tip.style.setProperty("--wuik-tooltip-shift", `${shift}px`);
  }

  readonly #show = (): void => {
    if (!this.#text()) {
      return;
    }
    const wasHidden = this.#tip.hidden;
    this.#tip.hidden = false;
    if (wasHidden) {
      this.#keepInViewport();
    }
    document.addEventListener("keydown", this.#handleKeydown);
  };

  readonly #hide = (): void => {
    this.#tip.hidden = true;
    document.removeEventListener("keydown", this.#handleKeydown);
  };

  readonly #handleKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      this.#hide();
    }
  };
}

if (!customElements.get("wuik-tooltip")) {
  customElements.define("wuik-tooltip", WuikTooltipElement);
}
