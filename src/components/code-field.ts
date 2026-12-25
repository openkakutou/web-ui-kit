/**
 * `<wuik-code-field label="Script" [value] [readonly]>` — a text field for
 * code: line numbers, a coloured layer under a transparent textarea (so the
 * caret, the selection, the keyboard and the screen reader are the browser's
 * own), Tab that types a tab, and the line a problem names marked. Drawn after
 * character-editor's own `code-editor.ts`; no editor library: a textarea over a
 * layer is what the job needs.
 *
 * The colouring is the app's: the `highlight` property takes the text and
 * returns tokens, `{ text, type? }` with a `type` of `comment`, `string`,
 * `number`, `keyword` or `function` (the kit colours them with its
 * `--wuik-syntax-*` tokens, in both themes, each measured at 4.5:1 or more on
 * the surface); another type, or no type, is plain. The tokens must add up to
 * the text exactly, else (and when `highlight` throws) the field draws it
 * plain: the layer can never drift from the caret.
 *
 * Keyboard. Tab types a tab; Escape then Tab leaves the field (a Tab that
 * cannot leave is a keyboard trap, WCAG 2.1.2, and the hint under the field
 * says so). Shift+Tab, a Tab with a modifier and the Tab of a read-only field
 * are the browser's. Undo and redo are the app's: Ctrl or Cmd with Z sends a
 * cancelable `wuik-undo`, with Y (or Shift+Z) a `wuik-redo`; an app that takes
 * its own history calls `preventDefault()` on the event and the browser's
 * undo does not run, an app that does not listen keeps it.
 *
 * `marked-line="252"` marks a line of the text (in `first-line`'s numbers) in the
 * gutter and with a band behind it, and a read-only field opens on it: not an
 * error, so no alert; `setProblem` is for that.
 *
 * `first-line="251"` says the text is a block of a longer file: the gutter and
 * `setProblem` count from that number (a whole number from 1; else 1). A
 * read-only field opens at its start, caret and scroll on the first line.
 *
 * Events: `wuik-input` (`detail.value`) on each change of the text. Methods:
 * `setProblem({ line, message } | null)` marks the line (from `first-line`, 1 by default, or `null` for
 * none) and says the message under the field, as an alert; `focus()`.
 */

import { onLocaleChange, t } from "../i18n/i18n.ts";
import { attachTemplate } from "./shadow-template.ts";

export interface CodeToken {
  text: string;
  type?: string;
}

export interface CodeProblem {
  /** In the numbers of the gutter (from `first-line`, 1 by default); null when the problem names no line. */
  line: number | null;
  message: string;
}

const TOKEN_TYPES = new Set([
  "comment",
  "string",
  "number",
  "keyword",
  "function",
]);

/** The lines kept above a marked line when a read-only field opens on it. */
const MARK_LINES_ABOVE = 3;

let nextInstanceId = 0;

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--wuik-space-1);
      min-width: 0;
      font-family: var(--wuik-font-family-base);
      font-size: var(--wuik-font-size-base);
      color: var(--wuik-color-text);
    }

    :host([hidden]) {
      display: none;
    }

    .frame {
      /* One row height for the gutter, the text and the mark: a whole number of pixels, so that a row of any of the three starts on the same pixel. */
      --code-line: calc(var(--wuik-font-size-sm) * 1.5);
      display: flex;
      height: var(--wuik-code-field-height, clamp(12rem, 45vh, 32rem));
      overflow: hidden;
      background: var(--wuik-color-surface);
      border: var(--wuik-border-width) solid var(--wuik-color-border-control);
      border-radius: var(--wuik-radius-control);
    }

    @supports (height: round(up, 1px, 1px)) {
      .frame {
        --code-line: round(up, calc(var(--wuik-font-size-sm) * 1.5), 1px);
      }
    }

    .frame:focus-within {
      outline: var(--wuik-focus-ring-width) solid var(--wuik-color-focus);
      outline-offset: calc(-1 * var(--wuik-focus-ring-width));
    }

    .gutter,
    .layer,
    textarea {
      margin: 0;
      padding: var(--wuik-space-2) var(--wuik-space-3);
      font-family: var(--wuik-font-family-mono);
      font-size: var(--wuik-font-size-sm);
      line-height: var(--code-line);
      tab-size: 4;
      box-sizing: border-box;
    }

    /* The numbers and the coloured text are not scrollers: they are moved by the scroll of the textarea, the one that scrolls (a scroller of their own was clamped or reset when its content was made again, and drifted). */
    .gutter-clip {
      flex: 0 0 auto;
      overflow: hidden;
      border-right: var(--wuik-border-width) solid var(--wuik-color-border);
    }

    .gutter {
      min-width: 3rem;
      padding-right: var(--wuik-space-2);
      text-align: right;
      color: var(--wuik-color-text-muted);
      user-select: none;
    }

    .gutter .is-marked {
      background: color-mix(in srgb, var(--wuik-color-text) 14%, transparent);
      color: var(--wuik-color-text);
      font-weight: var(--wuik-font-weight-bold);
    }

    .mark {
      position: absolute;
      left: 0;
      min-width: 100%;
      width: max-content;
      height: var(--code-line);
      box-sizing: border-box;
      /* Neutral, not the focus amber or the error red; the fill stays under 5 % so that every syntax colour keeps 4.5:1 on it (light theme: the function green is 4.98:1 on the surface), the two lines carry the mark. */
      background: color-mix(in srgb, var(--wuik-color-text) 4%, transparent);
      border-block: 1px solid
        color-mix(in srgb, var(--wuik-color-text) 40%, transparent);
      pointer-events: none;
    }

    .gutter .is-problem {
      background: var(--wuik-color-error);
      color: var(--wuik-color-on-error);
      font-weight: var(--wuik-font-weight-bold);
    }

    .surface {
      position: relative;
      flex: 1 1 auto;
      min-width: 0;
    }

    .layer-clip {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
    }

    .layer {
      position: relative;
      width: max-content;
      min-width: 100%;
      white-space: pre;
      color: var(--wuik-color-text);
    }

    textarea {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      white-space: pre;
      overflow-wrap: normal;
      overflow: auto;
      resize: none;
      color: transparent;
      caret-color: var(--wuik-color-text);
      background: transparent;
      border: 0;
      outline: none;
    }

    textarea::selection {
      color: transparent;
      background: color-mix(in srgb, var(--wuik-color-focus) 40%, transparent);
    }

    .token[data-type="comment"] {
      color: var(--wuik-syntax-comment);
      font-style: italic;
    }

    .token[data-type="string"] {
      color: var(--wuik-syntax-string);
    }

    .token[data-type="number"] {
      color: var(--wuik-syntax-number);
    }

    .token[data-type="keyword"] {
      color: var(--wuik-syntax-keyword);
      font-weight: var(--wuik-font-weight-bold);
    }

    .token[data-type="function"] {
      color: var(--wuik-syntax-function);
    }

    .hint,
    .problem {
      margin: 0;
      font-size: var(--wuik-font-size-sm);
    }

    .hint {
      color: var(--wuik-color-text-muted);
    }

    .problem {
      padding-left: var(--wuik-space-2);
      border-left: var(--wuik-border-width-strong) solid var(--wuik-color-error);
    }

    .problem[hidden] {
      display: none;
    }
  </style>
  <div class="frame">
    <div class="gutter-clip">
      <div class="gutter" aria-hidden="true"></div>
    </div>
    <div class="surface">
      <div class="layer-clip">
        <pre class="layer" aria-hidden="true"></pre>
      </div>
      <textarea spellcheck="false" wrap="off" autocapitalize="off"></textarea>
    </div>
  </div>
  <p class="hint"></p>
  <p class="problem" role="alert" hidden></p>
`;

function lineCount(text: string): number {
  return text.split("\n").length;
}

export class WuikCodeFieldElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["label", "value", "readonly", "first-line", "marked-line"];
  }

  readonly #gutter: HTMLElement;
  readonly #layer: HTMLElement;
  readonly #textarea: HTMLTextAreaElement;
  readonly #hint: HTMLElement;
  readonly #problemLine: HTMLElement;
  #highlight: ((text: string) => CodeToken[]) | null = null;
  #problem: CodeProblem | null = null;
  /** Escape lets the next Tab leave the field instead of typing a tab. */
  #tabLeaves = false;
  #warned = false;
  #unsubscribeLocaleChange: (() => void) | undefined;
  /** A read only field still has to scroll to its marked line, when it has a size. */
  #pendingOpen = false;
  #resizeObserver: ResizeObserver | undefined;

  constructor() {
    super();
    const shadow = attachTemplate(this, TEMPLATE);
    this.#gutter = shadow.querySelector(".gutter") as HTMLElement;
    this.#layer = shadow.querySelector(".layer") as HTMLElement;
    this.#textarea = shadow.querySelector("textarea") as HTMLTextAreaElement;
    this.#hint = shadow.querySelector(".hint") as HTMLElement;
    this.#problemLine = shadow.querySelector(".problem") as HTMLElement;

    const id = `wuik-code-field-${nextInstanceId++}`;
    this.#hint.id = `${id}-hint`;
    this.#problemLine.id = `${id}-problem`;

    this.#textarea.addEventListener("input", this.#handleInput);
    this.#textarea.addEventListener("scroll", this.#followScroll);
    this.#textarea.addEventListener("blur", () => {
      this.#tabLeaves = false;
    });
    this.#textarea.addEventListener("keydown", this.#handleKeydown);
  }

  connectedCallback(): void {
    this.#render();
    this.#unsubscribeLocaleChange = onLocaleChange(() => this.#render());
    if (typeof ResizeObserver !== "undefined") {
      this.#resizeObserver = new ResizeObserver(() => {
        this.#applyOpen();
        this.#followScroll();
      });
      this.#resizeObserver.observe(this.#textarea);
    }
  }

  disconnectedCallback(): void {
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = undefined;
    this.#unsubscribeLocaleChange?.();
    this.#unsubscribeLocaleChange = undefined;
  }

  attributeChangedCallback(name: string): void {
    if (name === "value") {
      this.#textarea.value = this.getAttribute("value") ?? "";
      this.#openReadOnlyAtStart();
    }
    if (name === "readonly" || name === "marked-line") {
      this.#openReadOnlyAtStart();
    }
    this.#render();
  }

  get value(): string {
    return this.#textarea.value;
  }

  set value(next: string) {
    this.#textarea.value = next;
    this.#openReadOnlyAtStart();
    this.#paint();
  }

  /**
   * A text set in a field nobody writes in is read from its first line: the
   * browser leaves the caret at the end of a text set by script, and focusing
   * the field (a dialog does) would scroll there. The scroll itself waits for
   * the field to have a size (`#applyOpen`): a field set up before it is shown
   * (in a closed dialog) has no line height to count in.
   */
  #openReadOnlyAtStart(): void {
    if (!this.hasAttribute("readonly")) {
      this.#pendingOpen = false;
      return;
    }
    const row = this.#markedRow();
    if (row === null) {
      this.#textarea.setSelectionRange(0, 0);
    } else {
      const lines = this.#textarea.value.split("\n");
      const start = lines.slice(0, row).join("\n").length + (row > 0 ? 1 : 0);
      this.#textarea.setSelectionRange(start, start);
    }
    this.#pendingOpen = true;
    this.#applyOpen();
  }

  /** Scrolls to the marked line (or the start) once the field is laid out; the observer calls it again until it is. */
  #applyOpen(): void {
    if (!this.#pendingOpen) {
      return;
    }
    if (
      typeof ResizeObserver !== "undefined" &&
      this.#textarea.clientHeight === 0
    ) {
      return;
    }
    this.#pendingOpen = false;
    const row = this.#markedRow();
    if (row === null) {
      this.#textarea.scrollTop = 0;
      this.#textarea.scrollLeft = 0;
      this.#followScroll();
      return;
    }
    const lineHeight = Number.parseFloat(
      getComputedStyle(this.#textarea).lineHeight,
    );
    const height = Number.isFinite(lineHeight) ? lineHeight : 0;
    // Whole pixels: a line height is not one, and text left between two pixels is drawn on either.
    this.#textarea.scrollTop = Math.round(
      Math.max(0, (row - MARK_LINES_ABOVE) * height),
    );
    this.#textarea.scrollLeft = 0;
    this.#followScroll();
    // The browser can move the offset by a pixel after this without a scroll event: read it again once laid out.
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(this.#followScroll);
    }
  }

  /** The index, from 0, of the marked line in the text, or `null` when none is marked or it is outside the text. */
  #markedRow(): number | null {
    const text = this.getAttribute("marked-line") ?? "";
    if (!/^[1-9][0-9]*$/.test(text)) {
      return null;
    }
    const row = Number(text) - this.#firstLine();
    if (row < 0 || row >= lineCount(this.#textarea.value)) {
      return null;
    }
    return row;
  }

  /** The number of the first line: `first-line` when it is a whole number from 1, else 1. */
  #firstLine(): number {
    const text = this.getAttribute("first-line") ?? "";
    if (!/^[1-9][0-9]*$/.test(text)) {
      return 1;
    }
    return Number(text);
  }

  /** Turns the text into tokens to colour, or `null` for plain text. */
  get highlight(): ((text: string) => CodeToken[]) | null {
    return this.#highlight;
  }

  set highlight(next: ((text: string) => CodeToken[]) | null) {
    this.#highlight = next;
    this.#paintLayer();
  }

  /** Marks the line and says the problem under the field; `null` clears it. */
  setProblem(problem: CodeProblem | null): void {
    this.#problem = problem;
    this.#paintProblem();
    this.#paintGutter();
  }

  focus(options?: FocusOptions): void {
    this.#textarea.focus(options);
  }

  #render(): void {
    const label = this.getAttribute("label");
    if (label) {
      this.#textarea.setAttribute("aria-label", label);
    } else {
      this.#textarea.removeAttribute("aria-label");
      if (!this.#warned) {
        this.#warned = true;
        console.warn(
          "<wuik-code-field>: no accessible name — add a label attribute.",
        );
      }
    }
    this.#textarea.readOnly = this.hasAttribute("readonly");
    if (this.hasAttribute("readonly")) {
      this.#hint.textContent = t("codeField.readOnly", "Read only.");
    } else {
      this.#hint.textContent = t(
        "codeField.tabHint",
        "Tab types a tab. Press Escape, then Tab, to leave the field.",
      );
    }
    this.#paint();
    this.#paintProblem();
  }

  #paint(): void {
    this.#paintLayer();
    this.#paintGutter();
  }

  #paintGutter(): void {
    const count = lineCount(this.#textarea.value);
    const first = this.#firstLine();
    const marked = this.#markedRow();
    this.#gutter.replaceChildren();
    for (let line = first; line < first + count; line += 1) {
      const cell = document.createElement("div");
      cell.textContent = String(line);
      if (this.#problem?.line === line) {
        cell.classList.add("is-problem");
      }
      if (marked === line - first) {
        cell.classList.add("is-marked");
      }
      this.#gutter.append(cell);
    }
    this.#followScroll();
  }

  /** The tokens of the app's colouring, or the whole text as one plain token when there is none or it does not add up. */
  #tokens(text: string): CodeToken[] {
    if (this.#highlight === null) {
      return [{ text }];
    }
    try {
      const tokens = this.#highlight(text);
      const joined = tokens.map((token) => token.text).join("");
      if (joined !== text) {
        return [{ text }];
      }
      return tokens;
    } catch {
      return [{ text }];
    }
  }

  #paintLayer(): void {
    this.#layer.replaceChildren();
    for (const token of this.#tokens(this.#textarea.value)) {
      if (token.type === undefined || !TOKEN_TYPES.has(token.type)) {
        this.#layer.append(document.createTextNode(token.text));
        continue;
      }
      const span = document.createElement("span");
      span.className = "token";
      span.dataset.type = token.type;
      span.textContent = token.text;
      this.#layer.append(span);
    }
    // A last empty line has height only when something follows it.
    this.#layer.append(document.createTextNode("\n"));
    const row = this.#markedRow();
    if (row !== null) {
      const mark = document.createElement("div");
      mark.className = "mark";
      mark.setAttribute("aria-hidden", "true");
      mark.style.top = `calc(var(--wuik-space-2) + ${row} * var(--code-line))`;
      this.#layer.append(mark);
    }
    this.#followScroll();
  }

  #paintProblem(): void {
    const problem = this.#problem;
    this.#problemLine.hidden = problem === null;
    const describedBy = [this.#hint.id];
    if (problem === null) {
      this.#problemLine.textContent = "";
      this.#textarea.removeAttribute("aria-invalid");
    } else {
      if (problem.line === null) {
        this.#problemLine.textContent = problem.message;
      } else {
        this.#problemLine.textContent = t(
          "codeField.problemAtLine",
          "Line {{line}}: {{message}}",
          { line: String(problem.line), message: problem.message },
        );
      }
      this.#textarea.setAttribute("aria-invalid", "true");
      describedBy.push(this.#problemLine.id);
    }
    this.#textarea.setAttribute("aria-describedby", describedBy.join(" "));
  }

  /**
   * The numbers and the coloured text are moved by the scroll of the textarea,
   * the only one: from here, after each time they are made again and when the
   * field is resized, so that no row of one can be on another row than the
   * same row of the text.
   */
  readonly #followScroll = (): void => {
    const x = this.#textarea.scrollLeft;
    const y = this.#textarea.scrollTop;
    this.#layer.style.transform = `translate(${-x}px, ${-y}px)`;
    this.#gutter.style.transform = `translateY(${-y}px)`;
  };

  readonly #handleInput = (): void => {
    this.#paint();
    this.dispatchEvent(
      new CustomEvent("wuik-input", {
        detail: { value: this.#textarea.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  /** Sends the event; true when the app took it (`preventDefault()`), so the browser's own undo must not run. */
  #sendHistoryEvent(name: "wuik-undo" | "wuik-redo"): boolean {
    const event = new CustomEvent(name, {
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    this.dispatchEvent(event);
    return event.defaultPrevented;
  }

  readonly #handleKeydown = (event: KeyboardEvent): void => {
    const command = (event.ctrlKey || event.metaKey) && !event.altKey;
    const key = event.key.toLowerCase();
    if (command && key === "z" && !event.shiftKey) {
      if (this.#sendHistoryEvent("wuik-undo")) {
        event.preventDefault();
      }
      return;
    }
    if (command && (key === "y" || (key === "z" && event.shiftKey))) {
      if (this.#sendHistoryEvent("wuik-redo")) {
        event.preventDefault();
      }
      return;
    }
    if (event.key === "Escape") {
      this.#tabLeaves = true;
      return;
    }
    const plainTab =
      event.key === "Tab" &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey;
    if (plainTab) {
      if (this.#tabLeaves || this.#textarea.readOnly) {
        return;
      }
      event.preventDefault();
      this.#textarea.setRangeText(
        "\t",
        this.#textarea.selectionStart,
        this.#textarea.selectionEnd,
        "end",
      );
      this.#textarea.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    this.#tabLeaves = false;
  };
}

if (!customElements.get("wuik-code-field")) {
  customElements.define("wuik-code-field", WuikCodeFieldElement);
}
