/**
 * `<wuik-progress label="Loading files" [value] [max] [value-text]>` — a
 * progress bar, for a load or an export that takes long enough to need one.
 * Drawn after what the apps show today: character-editor's file loader counts
 * `done` of `total` files (`src/input/character-file-input.ts`,
 * `LoadProgress`), character-viewer-web's GIF export and the stage and
 * lifebar editors' "Saving…" have a wait with no count.
 *
 * It has the `progressbar` role
 * (https://www.w3.org/WAI/ARIA/apg/patterns/meter/ describes the sibling
 * meter; the role itself is in the ARIA spec): `aria-valuemin` 0,
 * `aria-valuemax` from `max` (100 unless it is a positive number),
 * `aria-valuenow` from `value` clamped into the range. Without a `value`, or
 * with one that is not a number, the bar is indeterminate: no
 * `aria-valuenow`, as the spec says for an unknown progress, and a moving
 * segment. `value-text` is read out instead of the number (`aria-valuetext`,
 * "3 of 12 files"). The bar is not a live region: an app that must announce
 * a step does it in its own status line, once per step, not per percent.
 *
 * A bar has to be named: `label` is its `aria-label`; without it a
 * development-time warning is logged and no name is made up. The moving
 * segment slows under `prefers-reduced-motion: reduce` instead of stopping,
 * like `<wuik-spinner>`'s ring, so it still says that something is going on.
 */

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .track {
      position: relative;
      overflow: hidden;
      height: 0.5rem;
      box-sizing: border-box;
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
      background: var(--wuik-color-surface-raised);
    }

    .fill {
      height: 100%;
      background: var(--wuik-color-primary);
      transition: width var(--wuik-motion-fast) var(--wuik-motion-ease);
    }

    .track.is-indeterminate .fill {
      width: 40%;
      transition: none;
      animation: wuik-progress-slide 1.4s ease-in-out infinite;
    }

    @keyframes wuik-progress-slide {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(250%);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .track.is-indeterminate .fill {
        animation-duration: 3s;
      }
    }
  </style>
  <div class="track" role="progressbar" aria-valuemin="0"><div class="fill"></div></div>
`;

const DEFAULT_MAX = 100;

function numberOf(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") {
    return null;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

export class WuikProgressElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["label", "value", "max", "value-text"];
  }

  readonly #track: HTMLElement;
  readonly #fill: HTMLElement;
  #warned = false;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#track = shadow.querySelector(".track") as HTMLElement;
    this.#fill = shadow.querySelector(".fill") as HTMLElement;
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #render(): void {
    this.#renderName();
    const requestedMax = numberOf(this.getAttribute("max"));
    let max = DEFAULT_MAX;
    if (requestedMax !== null && requestedMax > 0) {
      max = requestedMax;
    }
    this.#track.setAttribute("aria-valuemax", String(max));

    const requested = numberOf(this.getAttribute("value"));
    this.#track.classList.toggle("is-indeterminate", requested === null);
    if (requested === null) {
      this.#track.removeAttribute("aria-valuenow");
      this.#fill.style.width = "";
    } else {
      const value = Math.min(Math.max(requested, 0), max);
      this.#track.setAttribute("aria-valuenow", String(value));
      this.#fill.style.width = `${(value / max) * 100}%`;
    }

    const valueText = this.getAttribute("value-text");
    if (valueText) {
      this.#track.setAttribute("aria-valuetext", valueText);
    } else {
      this.#track.removeAttribute("aria-valuetext");
    }
  }

  #renderName(): void {
    const label = this.getAttribute("label");
    if (label) {
      this.#track.setAttribute("aria-label", label);
      return;
    }
    this.#track.removeAttribute("aria-label");
    if (!this.#warned) {
      this.#warned = true;
      console.warn(
        "<wuik-progress>: no accessible name — add a label attribute.",
      );
    }
  }
}

if (!customElements.get("wuik-progress")) {
  customElements.define("wuik-progress", WuikProgressElement);
}
