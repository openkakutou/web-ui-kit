import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./list-row.ts";
import { attachListNavigation } from "./list-navigation.ts";

function mountList(labels: string[]): HTMLElement {
  const list = document.createElement("div");
  for (const label of labels) {
    const row = document.createElement("wuik-list-row");
    row.textContent = label;
    list.appendChild(row);
  }
  document.body.appendChild(list);
  return list;
}

const rowsOf = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>("wuik-list-row"),
];

const buttonOf = (row: HTMLElement) =>
  row.shadowRoot?.querySelector("button") as HTMLButtonElement;

const tabIndexes = (list: HTMLElement) =>
  rowsOf(list).map((row) => buttonOf(row).tabIndex);

function press(row: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...init,
  });
  buttonOf(row).dispatchEvent(event);
  return event;
}

const focused = (list: HTMLElement) =>
  rowsOf(list).findIndex(
    (row) => row.shadowRoot?.activeElement === buttonOf(row),
  );

describe("attachListNavigation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("leaves only the first row in the tab order", () => {
    const list = mountList(["Stand", "Walk", "Jump"]);
    attachListNavigation(list);
    expect(tabIndexes(list)).toEqual([0, -1, -1]);
  });

  it("moves the focus with ArrowDown, ArrowUp, Home and End and stops at the ends", () => {
    const list = mountList(["Stand", "Walk", "Jump"]);
    attachListNavigation(list);
    const [first, second, third] = rowsOf(list);
    buttonOf(first).focus();

    press(first, "ArrowDown");
    expect(focused(list)).toBe(1);
    press(second, "ArrowDown");
    expect(focused(list)).toBe(2);
    press(third, "ArrowDown");
    expect(focused(list)).toBe(2);
    press(third, "ArrowUp");
    expect(focused(list)).toBe(1);
    press(second, "Home");
    expect(focused(list)).toBe(0);
    press(first, "End");
    expect(focused(list)).toBe(2);
    press(third, "ArrowUp");
    press(second, "ArrowUp");
    press(first, "ArrowUp");
    expect(focused(list)).toBe(0);
  });

  it("moves the one tab stop with the focus", () => {
    const list = mountList(["Stand", "Walk", "Jump"]);
    attachListNavigation(list);
    buttonOf(rowsOf(list)[0]).focus();
    press(rowsOf(list)[0], "End");
    expect(tabIndexes(list)).toEqual([-1, -1, 0]);
  });

  it("makes the row focused from elsewhere the tab stop", () => {
    const list = mountList(["Stand", "Walk", "Jump"]);
    attachListNavigation(list);
    buttonOf(rowsOf(list)[1]).focus();
    expect(tabIndexes(list)).toEqual([-1, 0, -1]);
  });

  it("skips a row that is hidden itself or inside a hidden part of the list", () => {
    const list = mountList(["Stand", "Walk", "Jump", "Run"]);
    const [, walk, , run] = rowsOf(list);
    walk.hidden = true;
    const group = document.createElement("div");
    group.hidden = true;
    list.appendChild(group);
    group.appendChild(run);
    attachListNavigation(list);
    const [stand, , jump] = rowsOf(list);
    buttonOf(stand).focus();

    press(stand, "ArrowDown");
    expect(buttonOf(jump).getRootNode()).toBe(jump.shadowRoot);
    expect(jump.shadowRoot?.activeElement).toBe(buttonOf(jump));
    press(jump, "ArrowDown");
    expect(jump.shadowRoot?.activeElement).toBe(buttonOf(jump));
  });

  it("does not count a hidden screen around the whole list", () => {
    const list = mountList(["Stand", "Walk"]);
    const screen = document.createElement("section");
    screen.hidden = true;
    document.body.appendChild(screen);
    screen.appendChild(list);
    attachListNavigation(list);
    buttonOf(rowsOf(list)[0]).focus();
    press(rowsOf(list)[0], "ArrowDown");
    expect(tabIndexes(list)).toEqual([-1, 0]);
  });

  it("starts the tab stop on the preferred row when it is visible", () => {
    const list = mountList(["Stand", "Walk", "Jump"]);
    attachListNavigation(list, { preferredRow: () => rowsOf(list)[2] });
    expect(tabIndexes(list)).toEqual([-1, -1, 0]);
  });

  it("falls back to the first row when the preferred row is hidden", () => {
    const list = mountList(["Stand", "Walk", "Jump"]);
    rowsOf(list)[2].hidden = true;
    attachListNavigation(list, { preferredRow: () => rowsOf(list)[2] });
    expect(tabIndexes(list)).toEqual([0, -1, -1]);
  });

  describe("a selection made by the app", () => {
    const flush = () => Promise.resolve();

    it("puts the tab stop on the row the app marks selected, with no preferredRow", async () => {
      const list = mountList(["Stand", "Walk", "Jump"]);
      attachListNavigation(list);
      rowsOf(list)[2].setAttribute("selected", "");
      await flush();
      expect(tabIndexes(list)).toEqual([-1, -1, 0]);
    });

    it("moves it from a row the user used before, when the focus is not in the list", async () => {
      const list = mountList(["Stand", "Walk", "Jump"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[1]).focus();
      buttonOf(rowsOf(list)[1]).blur();
      expect(tabIndexes(list)).toEqual([-1, 0, -1]);
      rowsOf(list)[0].setAttribute("selected", "");
      await flush();
      expect(tabIndexes(list)).toEqual([0, -1, -1]);
    });

    it("leaves it on the row the user is on while the focus is in the list", async () => {
      const list = mountList(["Stand", "Walk", "Jump"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[1]).focus();
      rowsOf(list)[2].setAttribute("selected", "");
      await flush();
      expect(tabIndexes(list)).toEqual([-1, 0, -1]);
    });

    it("keeps the tab stop where it is when several rows are selected and one of them holds it", async () => {
      const list = mountList(["Stand", "Walk", "Jump"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[2]).focus();
      buttonOf(rowsOf(list)[2]).blur();
      rowsOf(list)[0].setAttribute("selected", "");
      rowsOf(list)[2].setAttribute("selected", "");
      await flush();
      expect(tabIndexes(list)).toEqual([-1, -1, 0]);
    });

    it("takes the first of the selected rows that are visible when none holds it", async () => {
      const list = mountList(["Stand", "Walk", "Jump"]);
      attachListNavigation(list);
      rowsOf(list)[0].hidden = true;
      rowsOf(list)[0].setAttribute("selected", "");
      rowsOf(list)[1].setAttribute("selected", "");
      rowsOf(list)[2].setAttribute("selected", "");
      await flush();
      expect(tabIndexes(list)).toEqual([-1, 0, -1]);
    });

    it("does nothing when the selection is removed", async () => {
      const list = mountList(["Stand", "Walk", "Jump"]);
      rowsOf(list)[2].setAttribute("selected", "");
      attachListNavigation(list);
      rowsOf(list)[2].removeAttribute("selected");
      await flush();
      expect(tabIndexes(list)).toEqual([0, -1, -1]);
    });
  });

  it("paints again when a row is added or shown later", async () => {
    const list = mountList(["Stand", "Walk"]);
    attachListNavigation(list);
    const extra = document.createElement("wuik-list-row");
    extra.textContent = "Jump";
    list.appendChild(extra);
    await Promise.resolve();
    expect(tabIndexes(list)).toEqual([0, -1, -1]);
  });

  describe("type to find", () => {
    it("goes to the next row with a word that starts with the typed letter", () => {
      const list = mountList(["Stand", "Walk", "State 200 (type: S)", "Jump"]);
      attachListNavigation(list);
      const rows = rowsOf(list);
      buttonOf(rows[0]).focus();

      press(rows[0], "j");
      expect(focused(list)).toBe(3);
    });

    it("matches any word of the row, not only the first", () => {
      const list = mountList(["Stand", "State 200 (type: S)"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      press(rowsOf(list)[0], "2");
      expect(focused(list)).toBe(1);
    });

    it("narrows the search with the next letters typed in a row, and starts again after a pause", () => {
      const list = mountList(["Stand", "Walk", "Wall slide", "Wave"]);
      attachListNavigation(list);
      const rows = rowsOf(list);
      buttonOf(rows[0]).focus();

      press(rows[0], "w");
      expect(focused(list)).toBe(1);
      press(rows[1], "a");
      expect(focused(list)).toBe(1);
      press(rows[1], "l");
      expect(focused(list)).toBe(1);
      press(rows[1], "l");
      expect(focused(list)).toBe(2);

      vi.advanceTimersByTime(1000);
      press(rows[2], "s");
      expect(focused(list)).toBe(0);
    });

    it("finds an accented name with the letter without its accent, and the reverse", () => {
      const list = mountList(["Stand", "Étourdi", "Elle"]);
      attachListNavigation(list);
      const rows = rowsOf(list);
      buttonOf(rows[0]).focus();
      press(rows[0], "e");
      expect(focused(list)).toBe(1);

      vi.advanceTimersByTime(1000);
      press(rows[1], "é");
      expect(focused(list)).toBe(2);
    });

    it("looks at the data-typeahead text of a row instead of its content", () => {
      const list = mountList(["Stand", "Jumping (12)", "Run"]);
      rowsOf(list)[1].dataset.typeahead = "Jumping";
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      press(rowsOf(list)[0], "1");
      expect(focused(list)).toBe(0);
      vi.advanceTimersByTime(1000);
      press(rowsOf(list)[0], "j");
      expect(focused(list)).toBe(1);
    });

    it("does not go to a hidden row", () => {
      const list = mountList(["Stand", "Jump", "Jab"]);
      rowsOf(list)[1].hidden = true;
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      press(rowsOf(list)[0], "j");
      expect(focused(list)).toBe(2);
    });

    it("leaves a key with Ctrl, Alt or Meta alone", () => {
      const list = mountList(["Stand", "Jump"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      const event = press(rowsOf(list)[0], "j", { ctrlKey: true });
      expect(event.defaultPrevented).toBe(false);
      expect(focused(list)).toBe(0);
    });

    it("leaves the Space key to the row's own button", () => {
      const list = mountList(["Stand", "Jump"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      const event = press(rowsOf(list)[0], " ");
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe("groups", () => {
    it("moves through the open groups' headers and rows, and over a closed group's rows", () => {
      const list = document.createElement("div");
      list.innerHTML = `
        <wuik-list-row id="h1" expandable expanded>Stance</wuik-list-row>
        <div id="b1"><wuik-list-row id="r1">Stand</wuik-list-row></div>
        <wuik-list-row id="h2" expandable>Jumping</wuik-list-row>
        <div id="b2" hidden><wuik-list-row id="r2">Jump up</wuik-list-row></div>
        <wuik-list-row id="h3" expandable>Hit</wuik-list-row>`;
      document.body.appendChild(list);
      attachListNavigation(list);
      const ids = () => {
        const index = focused(list);
        return rowsOf(list)[index]?.id;
      };
      const get = (id: string) => list.querySelector(`#${id}`) as HTMLElement;
      buttonOf(get("h1")).focus();
      press(get("h1"), "ArrowDown");
      expect(ids()).toBe("r1");
      press(get("r1"), "ArrowDown");
      expect(ids()).toBe("h2");
      press(get("h2"), "ArrowDown");
      expect(ids()).toBe("h3");
    });
  });

  describe("choosing rows", () => {
    function mountChoosing(labels: string[]) {
      const list = mountList(labels);
      const chosen: HTMLElement[][] = [];
      attachListNavigation(list, { onChoose: (rows) => chosen.push(rows) });
      return { list, chosen };
    }
    const labelsOf = (rows: HTMLElement[]) => rows.map((r) => r.textContent);

    it("never chooses anything without onChoose", () => {
      const list = mountList(["A", "B"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      press(rowsOf(list)[0], "ArrowDown");
      expect(focused(list)).toBe(1);
    });

    it("chooses the row an arrow key moves to", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C"]);
      buttonOf(rowsOf(list)[0]).focus();
      press(rowsOf(list)[0], "ArrowDown");
      expect(chosen.map(labelsOf)).toEqual([["B"]]);
    });

    it("chooses the row type to find lands on", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C"]);
      buttonOf(rowsOf(list)[0]).focus();
      press(rowsOf(list)[0], "c");
      expect(chosen.map(labelsOf)).toEqual([["C"]]);
    });

    it("searches, and does not extend the range, for a capital letter typed with Shift", () => {
      const { list, chosen } = mountChoosing([
        "Alpha",
        "Beta",
        "Charlie",
        "Delta",
      ]);
      const rows = rowsOf(list);
      buttonOf(rows[0]).focus();
      press(rows[0], "C", { shiftKey: true });
      expect(focused(list)).toBe(2);
      expect(chosen.map(labelsOf)).toEqual([["Charlie"]]);
      vi.advanceTimersByTime(1000);
      press(rows[2], "A", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([["Charlie"], ["Alpha"]]);
    });

    it("starts the next Shift+arrow range from the row the search landed on", () => {
      const { list, chosen } = mountChoosing([
        "Alpha",
        "Beta",
        "Charlie",
        "Delta",
      ]);
      const rows = rowsOf(list);
      buttonOf(rows[0]).focus();
      press(rows[0], "C", { shiftKey: true });
      press(rows[2], "ArrowDown", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([["Charlie"], ["Charlie", "Delta"]]);
    });

    it("extends the range from the row where it started with Shift and an arrow", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C", "D"]);
      const rows = rowsOf(list);
      buttonOf(rows[1]).focus();
      press(rows[1], "ArrowDown", { shiftKey: true });
      press(rows[2], "ArrowDown", { shiftKey: true });
      press(rows[3], "ArrowUp", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([
        ["B", "C"],
        ["B", "C", "D"],
        ["B", "C"],
      ]);
    });

    it("extends the range up to Home and End with Shift", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C", "D"]);
      const rows = rowsOf(list);
      buttonOf(rows[1]).focus();
      press(rows[1], "End", { shiftKey: true });
      press(rows[3], "Home", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([
        ["B", "C", "D"],
        ["A", "B"],
      ]);
    });

    it("leaves out the hidden rows of a range", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C"]);
      const rows = rowsOf(list);
      rows[1].hidden = true;
      buttonOf(rows[0]).focus();
      press(rows[0], "End", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([["A", "C"]]);
    });

    it("starts a new range from the row clicked", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C", "D"]);
      const rows = rowsOf(list);
      buttonOf(rows[2]).focus();
      buttonOf(rows[2]).click();
      press(rows[2], "ArrowDown", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([["C", "D"]]);
    });

    it("keeps the anchor on a Shift click, as the app extends the range itself", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C", "D"]);
      const rows = rowsOf(list);
      buttonOf(rows[0]).focus();
      buttonOf(rows[0]).click();
      buttonOf(rows[2]).focus();
      buttonOf(rows[2]).dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          composed: true,
          shiftKey: true,
        }),
      );
      press(rows[2], "ArrowDown", { shiftKey: true });
      expect(chosen.map(labelsOf)).toEqual([["A", "B", "C", "D"]]);
    });

    it("chooses every visible row with Ctrl+A and with Cmd+A, and keeps the key from the page", () => {
      const { list, chosen } = mountChoosing(["A", "B", "C"]);
      const rows = rowsOf(list);
      rows[1].hidden = true;
      buttonOf(rows[0]).focus();
      const ctrl = press(rows[0], "a", { ctrlKey: true });
      const meta = press(rows[0], "a", { metaKey: true });
      expect(ctrl.defaultPrevented).toBe(true);
      expect(meta.defaultPrevented).toBe(true);
      expect(chosen.map(labelsOf)).toEqual([
        ["A", "C"],
        ["A", "C"],
      ]);
    });

    it("leaves Ctrl+A to the page without onChoose", () => {
      const list = mountList(["A", "B"]);
      attachListNavigation(list);
      buttonOf(rowsOf(list)[0]).focus();
      expect(
        press(rowsOf(list)[0], "a", { ctrlKey: true }).defaultPrevented,
      ).toBe(false);
    });
  });

  it("stops everything once detached", async () => {
    const list = mountList(["Stand", "Walk"]);
    const detach = attachListNavigation(list);
    detach();
    buttonOf(rowsOf(list)[0]).focus();
    press(rowsOf(list)[0], "ArrowDown");
    expect(focused(list)).toBe(0);
    const extra = document.createElement("wuik-list-row");
    list.appendChild(extra);
    await Promise.resolve();
    expect(buttonOf(extra).tabIndex).toBe(0);
  });
});
