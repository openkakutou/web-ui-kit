/**
 * `<wuik-tabs>` + `<wuik-tab-panel>` — a keyboard-accessible tab strip.
 * `<wuik-tabs>` reads its light-DOM `<wuik-tab-panel label="…">` children
 * reactively (via `slotchange`, so adding/removing panels at runtime is a
 * first-class case) and builds the actual tab buttons itself. Activation is
 * automatic: moving focus with the arrow keys immediately selects the
 * corresponding panel — see `.vibe/decisions/004-tabs-automatic-activation.md`.
 *
 * An `orientation="vertical"` attribute lays the tab strip out as a column
 * (for a sidebar tab list) and swaps the active arrow-key pair to
 * ArrowUp/ArrowDown, per the ARIA APG; any other value (including omitted)
 * falls back to the default horizontal layout and ArrowLeft/ArrowRight, both
 * visually and behaviorally — see
 * `.vibe/decisions/020-tabs-vertical-orientation-and-baseline-shift-avoidance.md`.
 * Home/End are orientation-independent in both modes.
 *
 * Every selection the user makes emits a bubbling `wuik-tab-change` event (a name of its own: `wuik-change` from a slider inside a panel bubbles too),
 * `detail: { index, panel, trigger }`. `trigger` is `"navigation"` for the
 * arrow keys, Home and End (the selection follows focus, so an app usually
 * leaves focus on the strip) and `"activation"` for a click, Enter or Space
 * (an app may move focus into the panel). An activation of the already
 * selected tab is reported too. Nothing is emitted for the initial render.
 *
 * A tab's text follows the `label` of its panel when it changes (no need to
 * write into the strip's shadow root), the tab and its focus staying in place.
 *
 * The app selects a tab with `select(index)` or the `selectedIndex` property
 * (read it too: it follows the user's choices). That reports the change with
 * `trigger: "api"` so a handler can tell it from a user's, never moves the
 * focus, scrolls the tab into view, and ignores an index that is not a tab
 * (no wrap-around) as well as the tab already selected.
 *
 * When the strip holds more tabs than fit, an arrow at each end scrolls it
 * (hidden from screen readers and out of the Tab order: the arrow keys of the
 * tabs reach every tab) and the edge that hides tabs fades out
 * (a mask, so it works over any background) until it is scrolled to the end.
 * The arrows are only for a horizontal strip.
 */

/** What `wuik-tab-change` reports in `event.detail`. */
export interface TabChangeDetail {
  index: number;
  panel: HTMLElement;
  trigger: ChangeTrigger;
}

type ChangeTrigger = "navigation" | "activation" | "api";

let nextPanelId = 0;

export class WuikTabPanelElement extends HTMLElement {
  connectedCallback(): void {
    this.setAttribute("role", "tabpanel");
    if (!this.hasAttribute("tabindex")) {
      this.setAttribute("tabindex", "0");
    }
    if (!this.id) {
      this.id = `wuik-tab-panel-${nextPanelId++}`;
    }
  }
}

if (!customElements.get("wuik-tab-panel")) {
  customElements.define("wuik-tab-panel", WuikTabPanelElement);
}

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

    .strip {
      display: flex;
      align-items: stretch;
    }

    :host([orientation="vertical"]) .strip {
      display: contents;
    }

    .scroll {
      display: none;
      flex: none;
      align-items: center;
      justify-content: center;
      width: var(--wuik-control-height);
      padding: 0;
      border: none;
      border-bottom: 1px solid var(--wuik-color-border);
      background: none;
      color: var(--wuik-color-text);
      cursor: pointer;
    }

    .strip.has-overflow .scroll {
      display: flex;
    }

    .scroll:disabled {
      color: var(--wuik-color-text-muted);
      opacity: 0.5;
      cursor: default;
    }

    .scroll:not(:disabled):hover {
      background: var(--wuik-color-surface-raised);
    }

    .scroll::before {
      content: "";
      width: 0.5rem;
      height: 0.5rem;
      border-left: 2px solid currentColor;
      border-bottom: 2px solid currentColor;
      transform: rotate(45deg);
    }

    .scroll[data-scroll="end"]::before {
      transform: rotate(-135deg);
    }

    [role="tablist"] {
      position: relative;
      flex: 1;
      min-width: 0;
      display: flex;
      gap: var(--wuik-space-1);
      overflow-x: auto;
      border-bottom: 1px solid var(--wuik-color-border);
    }

    [role="tablist"] {
      --wuik-tabs-fade-direction: to right;
    }

    :host([orientation="vertical"]) [role="tablist"] {
      --wuik-tabs-fade-direction: to bottom;
    }

    /* Only the alpha of a mask counts, so any opaque token will do. */
    [role="tablist"].can-scroll-end {
      mask-image: linear-gradient(
        var(--wuik-tabs-fade-direction),
        var(--wuik-color-text) calc(100% - var(--wuik-space-5)),
        transparent
      );
    }

    [role="tablist"].can-scroll-start {
      mask-image: linear-gradient(
        var(--wuik-tabs-fade-direction),
        transparent,
        var(--wuik-color-text) var(--wuik-space-5)
      );
    }

    [role="tablist"].can-scroll-start.can-scroll-end {
      mask-image: linear-gradient(
        var(--wuik-tabs-fade-direction),
        transparent,
        var(--wuik-color-text) var(--wuik-space-5),
        var(--wuik-color-text) calc(100% - var(--wuik-space-5)),
        transparent
      );
    }

    :host([orientation="vertical"]) [role="tablist"] {
      flex-direction: column;
      overflow-x: visible;
      overflow-y: auto;
      border-bottom: none;
      border-right: 1px solid var(--wuik-color-border);
    }

    [role="tab"] {
      appearance: none;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      padding: var(--wuik-space-2) var(--wuik-space-3);
      min-height: var(--wuik-control-height);
      transition: border-color var(--wuik-motion-fast) var(--wuik-motion-ease);
      font: inherit;
      color: var(--wuik-color-text-muted);
      cursor: pointer;
      white-space: nowrap;
    }

    :host([orientation="vertical"]) [role="tab"] {
      border-bottom: none;
      border-right: 2px solid transparent;
      text-align: left;
      white-space: normal;
      word-break: break-word;
    }

    [role="tab"][aria-selected="true"] {
      color: var(--wuik-color-text);
      border-bottom-color: var(--wuik-color-primary);
      font-weight: var(--wuik-font-weight-medium);
    }

    :host([orientation="vertical"]) [role="tab"][aria-selected="true"] {
      border-bottom-color: transparent;
      border-right-color: var(--wuik-color-primary);
    }

    [role="tab"]:focus-visible {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }
  </style>
  <div class="strip">
    <button type="button" class="scroll" data-scroll="start" tabindex="-1" aria-hidden="true"></button>
    <div role="tablist"></div>
    <button type="button" class="scroll" data-scroll="end" tabindex="-1" aria-hidden="true"></button>
  </div>
  <slot></slot>
`;

export class WuikTabsElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["orientation"];
  }

  readonly #strip: HTMLElement;
  readonly #tablist: HTMLElement;
  readonly #scrollStart: HTMLButtonElement;
  readonly #scrollEnd: HTMLButtonElement;
  readonly #slot: HTMLSlotElement;
  #panels: WuikTabPanelElement[] = [];
  #tabButtons: HTMLButtonElement[] = [];
  #selectedIndex = 0;
  #resizeObserver: ResizeObserver | undefined;
  /** Watches the `label` of each panel: a tab's text is its panel's label, whenever it changes. */
  readonly #labelObserver = new MutationObserver((records) => {
    for (const record of records) {
      this.#relabel(record.target as HTMLElement);
    }
  });

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#strip = shadow.querySelector(".strip") as HTMLElement;
    this.#tablist = shadow.querySelector('[role="tablist"]') as HTMLElement;
    this.#scrollStart = shadow.querySelector(
      'button[data-scroll="start"]',
    ) as HTMLButtonElement;
    this.#scrollEnd = shadow.querySelector(
      'button[data-scroll="end"]',
    ) as HTMLButtonElement;
    this.#scrollStart.addEventListener("click", () => this.#scrollStrip(-1));
    this.#scrollEnd.addEventListener("click", () => this.#scrollStrip(1));
    this.#slot = shadow.querySelector("slot") as HTMLSlotElement;
    this.#slot.addEventListener("slotchange", this.#handleSlotChange);
    this.#tablist.addEventListener("keydown", this.#handleKeydown);
    this.#tablist.addEventListener("click", this.#handleClick);
    this.#tablist.addEventListener("scroll", this.#updateScrollHint);
  }

  connectedCallback(): void {
    this.#syncOrientationAria();
    this.#handleSlotChange();
    if (typeof ResizeObserver === "function") {
      this.#resizeObserver = new ResizeObserver(this.#updateScrollHint);
      this.#resizeObserver.observe(this.#tablist);
    }
  }

  disconnectedCallback(): void {
    this.#labelObserver.disconnect();
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = undefined;
  }

  attributeChangedCallback(): void {
    this.#syncOrientationAria();
    this.#updateScrollHint();
  }

  /**
   * Any attribute value other than the literal "vertical" (including
   * omitted or malformed values) resolves to "horizontal" — the same value
   * both the CSS attribute selectors and the keydown handler read, so
   * layout and keyboard behavior can never disagree on a fallback.
   */
  #isVertical(): boolean {
    return this.getAttribute("orientation") === "vertical";
  }

  #syncOrientationAria(): void {
    if (this.#isVertical()) {
      this.#tablist.setAttribute("aria-orientation", "vertical");
    } else {
      this.#tablist.removeAttribute("aria-orientation");
    }
  }

  readonly #handleSlotChange = (): void => {
    const assigned = this.#slot
      .assignedElements()
      .filter(
        (el): el is WuikTabPanelElement =>
          el.tagName.toLowerCase() === "wuik-tab-panel",
      );

    this.#panels = assigned;
    this.#labelObserver.disconnect();
    for (const panel of assigned) {
      this.#labelObserver.observe(panel, {
        attributes: true,
        attributeFilter: ["label"],
      });
    }
    if (this.#selectedIndex >= assigned.length) {
      this.#selectedIndex = Math.max(0, assigned.length - 1);
    }

    this.#tablist.innerHTML = "";
    this.#tabButtons = assigned.map((panel, index) => {
      // Assigned here rather than left to WuikTabPanelElement's own
      // connectedCallback: the tabs host's connectedCallback runs before its
      // children's (custom element reactions fire in tree order, parent
      // first), so a panel's own id may not exist yet at this point.
      if (!panel.id) {
        panel.id = `wuik-tab-panel-${nextPanelId++}`;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "tab");
      button.id = `${panel.id}-tab`;
      button.setAttribute("aria-controls", panel.id);
      button.textContent = panel.getAttribute("label") ?? `Tab ${index + 1}`;
      this.#tablist.appendChild(button);
      return button;
    });

    this.#render();
    this.#updateScrollHint();
  };

  /** Writes a panel's new `label` into its tab's text and its own name, leaving the tab (and its focus) in place. */
  #relabel(panel: HTMLElement): void {
    const index = this.#panels.indexOf(panel as WuikTabPanelElement);
    const button = this.#tabButtons[index];
    if (button === undefined) {
      return;
    }
    const label = panel.getAttribute("label") ?? `Tab ${index + 1}`;
    button.textContent = label;
    panel.setAttribute("aria-label", label);
    this.#updateScrollHint();
  }

  /**
   * Marks the strip's start and/or end as hiding tabs. A remainder under one
   * pixel counts as reached. shortcut: measured left-to-right only, an
   * right-to-left page would fade the wrong edge; revisit with RTL support.
   */
  readonly #updateScrollHint = (): void => {
    const vertical = this.#isVertical();
    const visible = vertical
      ? this.#tablist.clientHeight
      : this.#tablist.clientWidth;
    const total = vertical
      ? this.#tablist.scrollHeight
      : this.#tablist.scrollWidth;
    const position = vertical
      ? this.#tablist.scrollTop
      : this.#tablist.scrollLeft;
    const canScrollStart = position > 1;
    const canScrollEnd = position + visible < total - 1;
    this.#tablist.classList.toggle("can-scroll-start", canScrollStart);
    this.#tablist.classList.toggle("can-scroll-end", canScrollEnd);
    // Decided from the room the strip has with no arrow in it, so that
    // showing the arrows (which take room) can never hide them again.
    this.#strip.classList.toggle(
      "has-overflow",
      !vertical && total > this.#strip.clientWidth,
    );
    this.#scrollStart.disabled = !canScrollStart;
    this.#scrollEnd.disabled = !canScrollEnd;
  };

  /** Scrolls the strip by most of its width, at once for a user who asks for reduced motion. */
  #scrollStrip(direction: -1 | 1): void {
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let behavior: ScrollBehavior = "smooth";
    if (reduced) {
      behavior = "auto";
    }
    const left = direction * this.#tablist.clientWidth * 0.75;
    if (typeof this.#tablist.scrollBy === "function") {
      this.#tablist.scrollBy({ left, behavior });
    } else {
      this.#tablist.scrollLeft += left;
    }
  }

  /** Scrolls the strip, if it has to, so that the tab is fully in it. */
  #revealTab(index: number): void {
    const button = this.#tabButtons[index];
    if (this.#isVertical() || button === undefined) {
      return;
    }
    const left = button.offsetLeft;
    const right = left + button.offsetWidth;
    const tablist = this.#tablist;
    if (left < tablist.scrollLeft) {
      tablist.scrollLeft = left;
    } else if (right > tablist.scrollLeft + tablist.clientWidth) {
      tablist.scrollLeft = right - tablist.clientWidth;
    }
  }

  get selectedIndex(): number {
    return this.#selectedIndex;
  }

  set selectedIndex(index: number) {
    this.select(index);
  }

  /**
   * Selects a tab from the app's code: no focus move, `wuik-tab-change` with
   * `trigger: "api"`. An index that is not a tab, or the selected one, does
   * nothing.
   */
  select(index: number): void {
    const valid =
      Number.isInteger(index) && index >= 0 && index < this.#panels.length;
    if (!valid || index === this.#selectedIndex) {
      return;
    }
    this.#commit(index, "api");
  }

  readonly #handleKeydown = (event: Event): void => {
    const keyboardEvent = event as KeyboardEvent;
    const target = event.target as HTMLElement;
    if (target.getAttribute("role") !== "tab") {
      return;
    }
    const vertical = this.#isVertical();
    switch (keyboardEvent.key) {
      case "ArrowRight":
        if (!vertical) {
          this.#selectIndex(this.#selectedIndex + 1, "navigation");
          keyboardEvent.preventDefault();
        }
        break;
      case "ArrowLeft":
        if (!vertical) {
          this.#selectIndex(this.#selectedIndex - 1, "navigation");
          keyboardEvent.preventDefault();
        }
        break;
      case "ArrowDown":
        if (vertical) {
          this.#selectIndex(this.#selectedIndex + 1, "navigation");
          keyboardEvent.preventDefault();
        }
        break;
      case "ArrowUp":
        if (vertical) {
          this.#selectIndex(this.#selectedIndex - 1, "navigation");
          keyboardEvent.preventDefault();
        }
        break;
      case "Home":
        this.#selectIndex(0, "navigation");
        keyboardEvent.preventDefault();
        break;
      case "End":
        this.#selectIndex(this.#panels.length - 1, "navigation");
        keyboardEvent.preventDefault();
        break;
      default:
        break;
    }
  };

  readonly #handleClick = (event: Event): void => {
    const button = (event.target as HTMLElement).closest('[role="tab"]');
    if (!button) {
      return;
    }
    const index = this.#tabButtons.indexOf(button as HTMLButtonElement);
    if (index !== -1) {
      this.#selectIndex(index, "activation");
    }
  };

  #selectIndex(rawIndex: number, trigger: ChangeTrigger): void {
    const length = this.#panels.length;
    if (length === 0) {
      return;
    }
    const newIndex = ((rawIndex % length) + length) % length;
    this.#commit(newIndex, trigger);
  }

  #commit(newIndex: number, trigger: ChangeTrigger): void {
    const previousIndex = this.#selectedIndex;
    const activeElement =
      this.shadowRoot?.activeElement ?? document.activeElement;
    const focusWasOnSelection =
      activeElement === this.#tabButtons[previousIndex] ||
      (this.#panels[previousIndex]?.contains(activeElement) ?? false);
    // The app's own change never takes the focus from where the user has it.
    const shouldFollowFocus = focusWasOnSelection && trigger !== "api";

    this.#selectedIndex = newIndex;
    this.#render();
    this.#revealTab(newIndex);

    if (shouldFollowFocus) {
      this.#tabButtons[newIndex]?.focus();
    }

    this.dispatchEvent(
      new CustomEvent("wuik-tab-change", {
        detail: {
          index: newIndex,
          panel: this.#panels[newIndex],
          trigger,
        } satisfies TabChangeDetail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  #render(): void {
    this.#panels.forEach((panel, index) => {
      const isSelected = index === this.#selectedIndex;
      const button = this.#tabButtons[index];
      button.setAttribute("aria-selected", String(isSelected));
      button.tabIndex = isSelected ? 0 : -1;
      panel.hidden = !isSelected;
      // `aria-labelledby` cannot point at the tab: it is in this element's
      // shadow tree and the panel in the page's. The panel is named by text.
      panel.setAttribute("aria-label", button.textContent ?? "");
    });
  }
}

if (!customElements.get("wuik-tabs")) {
  customElements.define("wuik-tabs", WuikTabsElement);
}
