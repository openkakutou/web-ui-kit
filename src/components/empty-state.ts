/**
 * `<wuik-empty-state heading="…" description="…">` — what a panel says when
 * it has nothing to show yet: a short title, a sentence on what to do, and
 * the action that does it. Drawn after the apps' own "empty" lines, which are
 * a muted paragraph each: character-editor's animation, state and command
 * editors (`animations/animation-editor.ts` "No frames yet.",
 * `editors/state-editor.ts`, `commands/command-editor.ts`), stage-editor's
 * layer panel and BGCtrl editor (`editor/layer-panel.ts`,
 * `editor/bgctrl-editor.ts`), character-viewer-web's lists
 * (`viewer/animation-list.ts`, `game-mode/command-list.ts`) and lifebar-editor's
 * sprite browser (`viewer/sprite-browser.ts`).
 *
 * Slots: `icon` (a glyph or an image, decorative: give it `aria-hidden`),
 * the default one (the description, which wins over the `description`
 * attribute) and `actions` (buttons, shown only once something is in it).
 * The title is plain text: a heading of the page's outline only with
 * `heading-level="1"`–`"6"` (another value gives 2), since an empty panel
 * should not add a heading to the outline of a page that has its own.
 * The state is static: it is not a live region, an app that must announce
 * that a list became empty says so in its own status line.
 */

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--wuik-space-2);
      padding: var(--wuik-space-6) var(--wuik-space-4);
      box-sizing: border-box;
      text-align: center;
      font-family: var(--wuik-font-family-base);
      font-size: var(--wuik-font-size-base);
      line-height: var(--wuik-line-height-base);
      color: var(--wuik-color-text);
    }

    :host([hidden]) {
      display: none;
    }

    [hidden] {
      display: none;
    }

    .icon {
      color: var(--wuik-color-text-muted);
      font-size: var(--wuik-font-size-lg);
    }

    .heading {
      font-weight: var(--wuik-font-weight-medium);
    }

    .description {
      max-width: 28rem;
      color: var(--wuik-color-text-muted);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--wuik-space-2);
      margin-top: var(--wuik-space-2);
    }
  </style>
  <div class="icon"><slot name="icon"></slot></div>
  <div class="heading" hidden></div>
  <div class="description" hidden><slot></slot><span class="description-text"></span></div>
  <div class="actions" hidden><slot name="actions"></slot></div>
`;

export class WuikEmptyStateElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["heading", "description", "heading-level"];
  }

  readonly #heading: HTMLElement;
  readonly #description: HTMLElement;
  readonly #descriptionText: HTMLElement;
  readonly #defaultSlot: HTMLSlotElement;
  readonly #actions: HTMLElement;
  readonly #actionsSlot: HTMLSlotElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#heading = shadow.querySelector(".heading") as HTMLElement;
    this.#description = shadow.querySelector(".description") as HTMLElement;
    this.#descriptionText = shadow.querySelector(
      ".description-text",
    ) as HTMLElement;
    this.#defaultSlot = shadow.querySelector(
      ".description slot",
    ) as HTMLSlotElement;
    this.#actions = shadow.querySelector(".actions") as HTMLElement;
    this.#actionsSlot = shadow.querySelector(
      'slot[name="actions"]',
    ) as HTMLSlotElement;
    this.#defaultSlot.addEventListener("slotchange", () => this.#render());
    this.#actionsSlot.addEventListener("slotchange", () => this.#render());
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #render(): void {
    const heading = this.getAttribute("heading") ?? "";
    this.#heading.textContent = heading;
    this.#heading.hidden = heading === "";
    this.#renderHeadingRole();

    const hasSlotted = this.#defaultSlot
      .assignedNodes()
      .some(
        (node) =>
          node.nodeType !== Node.TEXT_NODE ||
          (node.textContent ?? "").trim() !== "",
      );
    let text = "";
    if (!hasSlotted) {
      text = this.getAttribute("description") ?? "";
    }
    this.#descriptionText.textContent = text;
    this.#description.hidden = !hasSlotted && text === "";

    this.#actions.hidden = this.#actionsSlot.assignedElements().length === 0;
  }

  #renderHeadingRole(): void {
    const requested = this.getAttribute("heading-level");
    if (requested === null) {
      this.#heading.removeAttribute("role");
      this.#heading.removeAttribute("aria-level");
      return;
    }
    const level = Number(requested);
    let ariaLevel = "2";
    if (Number.isInteger(level) && level >= 1 && level <= 6) {
      ariaLevel = String(level);
    }
    this.#heading.setAttribute("role", "heading");
    this.#heading.setAttribute("aria-level", ariaLevel);
  }
}

if (!customElements.get("wuik-empty-state")) {
  customElements.define("wuik-empty-state", WuikEmptyStateElement);
}
