/**
 * `attachListNavigation(list, options?)` — makes a list of `<wuik-list-row>`
 * one tab stop, with the keyboard behaviour of the roving tabindex of the
 * WAI-ARIA Authoring Practices (https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex):
 * the row last used is the only one in the tab order, ArrowDown/ArrowUp move
 * to the next/previous row (no wrap), Home/End go to the first/last row.
 *
 * Typing the start of a word of a row's text goes to the next row that has it
 * (type-ahead, as in the listbox pattern:
 * https://www.w3.org/WAI/ARIA/apg/patterns/listbox/; the pattern gives Shift
 * to Up/Down/Home/End only, so a letter typed with Shift, a capital, searches
 * like any other and never extends a range). Case and accents are
 * ignored on both sides, so "e" finds "Étourdi". A row can set what typing
 * looks at with its `data-typeahead` text (a group header with a count in it).
 * A pause of 700 ms starts a new search.
 *
 * The rows are the ones the list holds when a key is pressed: a row that is
 * `hidden`, or inside a `hidden` part of the list (a closed group), is skipped
 * everywhere; a `hidden` part around the whole list does not count. A list
 * built again, or one that shows and hides rows, needs nothing more.
 *
 * `preferredRow` names the row that holds the tab stop until a row has been
 * used (the selected one), when it is visible. A row that the app marks with
 * the `selected` attribute takes the tab stop too, as long as the focus is not
 * in the list, so an app that selects from its own code needs nothing more.
 *
 * With `onChoose`, the keys also choose rows, as in the multi-select listbox
 * pattern: an arrow key, Home, End or type-ahead choose the row they land on;
 * with Shift, an arrow key, Home or End choose the range from the anchor (the row last clicked or
 * moved to without Shift) to that row; Ctrl+A or Cmd+A chooses every visible
 * row. `onChoose` gets the rows in list order. Without it, the keys only move
 * the focus and Ctrl/Cmd/Alt combinations are left alone. A Shift+click is the
 * app's to handle: it does not move the anchor.
 *
 * Returns a function that detaches everything.
 */

const ROW_SELECTOR = "wuik-list-row";
/** A pause this long between two keys starts a new search. */
const TYPE_AHEAD_RESET_MS = 700;

export interface ListNavigationOptions {
  /** The row that holds the tab stop before any row has been used. */
  preferredRow?: () => HTMLElement | null;
  /** Called with the rows a key chose, in list order. */
  onChoose?: (rows: HTMLElement[]) => void;
}

function innerButton(row: HTMLElement): HTMLButtonElement | null {
  return row.shadowRoot?.querySelector("button") ?? null;
}

function hiddenInsideList(row: HTMLElement, list: HTMLElement): boolean {
  let part: HTMLElement | null = row;
  while (part !== null && part !== list) {
    if (part.hidden) {
      return true;
    }
    part = part.parentElement;
  }
  return false;
}

function visibleRows(list: HTMLElement): HTMLElement[] {
  const rows = [...list.querySelectorAll<HTMLElement>(ROW_SELECTOR)];
  return rows.filter((row) => !hiddenInsideList(row, list));
}

/** Lower case without accents. */
function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** The words of a row's text: "State 200 (type: S)" gives state, 200, type, s. */
function wordsOf(row: HTMLElement): string[] {
  const text = fold(row.dataset.typeahead ?? row.textContent ?? "");
  return text.split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "");
}

function between(rows: HTMLElement[], a: number, b: number): HTMLElement[] {
  return rows.slice(Math.min(a, b), Math.max(a, b) + 1);
}

export function attachListNavigation(
  list: HTMLElement,
  options: ListNavigationOptions = {},
): () => void {
  let current: HTMLElement | null = null;
  let anchor: HTMLElement | null = null;
  let typed = "";
  let typedAt = 0;

  function tabStopRow(rows: HTMLElement[]): HTMLElement | null {
    if (current !== null && rows.includes(current)) {
      return current;
    }
    const preferred = options.preferredRow?.() ?? null;
    if (preferred !== null && rows.includes(preferred)) {
      return preferred;
    }
    return rows[0] ?? null;
  }

  function paint(): void {
    const stop = tabStopRow(visibleRows(list));
    for (const row of list.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
      const button = innerButton(row);
      if (button) {
        button.tabIndex = row === stop ? 0 : -1;
      }
    }
  }

  function rowOfEvent(event: Event): HTMLElement | null {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return null;
    }
    return target.closest<HTMLElement>(ROW_SELECTOR);
  }

  /** Moves the focus to a row and, with `onChoose`, chooses it or the range up to it. */
  function moveTo(
    rows: HTMLElement[],
    row: HTMLElement,
    extend: boolean,
  ): void {
    current = row;
    paint();
    innerButton(row)?.focus();
    if (options.onChoose === undefined) {
      return;
    }
    if (!extend || anchor === null || !rows.includes(anchor)) {
      anchor = row;
      options.onChoose([row]);
      return;
    }
    options.onChoose(between(rows, rows.indexOf(anchor), rows.indexOf(row)));
  }

  function typeAhead(rows: HTMLElement[], from: number, key: string): void {
    const now = Date.now();
    if (now - typedAt > TYPE_AHEAD_RESET_MS) {
      typed = "";
    }
    typedAt = now;
    typed += fold(key);
    // A new search starts after the current row; one that goes on may stay on it.
    const start = typed.length === 1 ? from + 1 : from;
    for (let step = 0; step < rows.length; step += 1) {
      const row = rows[(start + step) % rows.length] as HTMLElement;
      if (wordsOf(row).some((word) => word.startsWith(typed))) {
        moveTo(rows, row, false);
        return;
      }
    }
  }

  function targetIndex(key: string, from: number, last: number): number {
    if (key === "ArrowDown") {
      return Math.min(from + 1, last);
    }
    if (key === "ArrowUp") {
      return Math.max(from - 1, 0);
    }
    if (key === "Home") {
      return 0;
    }
    if (key === "End") {
      return last;
    }
    return -1;
  }

  const handleKeydown = (event: KeyboardEvent): void => {
    const row = rowOfEvent(event);
    if (row === null) {
      return;
    }
    const rows = visibleRows(list);
    const from = rows.indexOf(row);
    if (from < 0) {
      return;
    }
    const withCommand = event.ctrlKey || event.metaKey;
    if (withCommand && event.key.toLowerCase() === "a" && !event.altKey) {
      if (options.onChoose !== undefined) {
        event.preventDefault();
        options.onChoose(rows);
      }
      return;
    }
    if (withCommand || event.altKey) {
      return;
    }
    if (anchor === null || !rows.includes(anchor)) {
      anchor = row;
    }
    const target = targetIndex(event.key, from, rows.length - 1);
    if (target >= 0) {
      event.preventDefault();
      moveTo(rows, rows[target] as HTMLElement, event.shiftKey);
      return;
    }
    if (event.key.length === 1 && event.key !== " ") {
      event.preventDefault();
      typeAhead(rows, from, event.key);
    }
  };

  // A click or a focus from elsewhere makes that row the tab stop too.
  const handleFocusin = (event: FocusEvent): void => {
    const row = rowOfEvent(event);
    if (row === null || row === current) {
      return;
    }
    current = row;
    paint();
  };

  const handleClick = (event: MouseEvent): void => {
    const row = rowOfEvent(event);
    if (row !== null && !event.shiftKey) {
      anchor = row;
    }
  };

  list.addEventListener("keydown", handleKeydown);
  list.addEventListener("focusin", handleFocusin);
  list.addEventListener("click", handleClick);

  /**
   * A row the app marks `selected` gets the tab stop, as the listbox pattern
   * puts the focus on the selected option when the user comes in. Not while
   * the focus is in the list: the user is moving there, and an app that
   * chooses rows as they go (`onChoose`) marks them under the user's hands.
   * When several rows are selected, the row holding the tab stop keeps it if
   * it is one of them, else the first visible one takes it.
   */
  function followAppSelection(): void {
    if (list.contains(document.activeElement)) {
      return;
    }
    const rows = visibleRows(list);
    const selectedRows = rows.filter((row) => row.hasAttribute("selected"));
    const [first] = selectedRows;
    if (first === undefined) {
      return;
    }
    if (current === null || !selectedRows.includes(current)) {
      current = first;
    }
  }

  // A row builds its inner button when connected, and rows come and go:
  // paint again after each change of the list.
  const observer = new MutationObserver((records) => {
    if (records.some((record) => record.attributeName === "selected")) {
      followAppSelection();
    }
    paint();
  });
  observer.observe(list, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "selected"],
  });
  paint();

  return () => {
    list.removeEventListener("keydown", handleKeydown);
    list.removeEventListener("focusin", handleFocusin);
    list.removeEventListener("click", handleClick);
    observer.disconnect();
  };
}
