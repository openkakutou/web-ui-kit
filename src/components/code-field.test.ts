import { afterEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./code-field.ts";

type CodeFieldElement = HTMLElement & {
  value: string;
  highlight: ((text: string) => { text: string; type?: string }[]) | null;
  setProblem(problem: { line: number | null; message: string } | null): void;
};

function mountField(
  attributes: Record<string, string> = { label: "Script" },
): CodeFieldElement {
  const field = document.createElement("wuik-code-field") as CodeFieldElement;
  for (const [name, value] of Object.entries(attributes)) {
    field.setAttribute(name, value);
  }
  document.body.appendChild(field);
  return field;
}

const part = (field: Element, selector: string) =>
  field.shadowRoot?.querySelector(selector) as HTMLElement;
const textarea = (field: Element) =>
  part(field, "textarea") as HTMLTextAreaElement;
const gutterCells = (field: Element) =>
  [
    ...(field.shadowRoot?.querySelectorAll(".gutter div") ?? []),
  ] as HTMLElement[];

function type(field: Element, text: string) {
  const area = textarea(field);
  area.value = text;
  area.dispatchEvent(new Event("input", { bubbles: true }));
}

function press(field: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  textarea(field).dispatchEvent(event);
  return event;
}

describe("wuik-code-field", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  describe("the text field", () => {
    it("is a native textarea named by label, with the text of value, no spellcheck and no wrapping", () => {
      const field = mountField({ label: "Script", value: "a\nb" });
      expect(textarea(field).value).toBe("a\nb");
      expect(textarea(field).getAttribute("aria-label")).toBe("Script");
      expect(textarea(field).getAttribute("spellcheck")).toBe("false");
      expect(textarea(field).wrap).toBe("off");
    });

    it("warns, and makes up no name, when it has no label", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const field = mountField({});
      expect(warn).toHaveBeenCalledOnce();
      expect(textarea(field).hasAttribute("aria-label")).toBe(false);
    });

    it("has a value property that reads and writes the text, and repaints", () => {
      const field = mountField({ label: "S", value: "one" });
      field.value = "one\ntwo\nthree";
      expect(textarea(field).value).toBe("one\ntwo\nthree");
      expect(field.value).toBe("one\ntwo\nthree");
      expect(gutterCells(field)).toHaveLength(3);
    });

    it("tells the app of each change with wuik-input, carrying the text", () => {
      const field = mountField();
      const heard = vi.fn();
      field.addEventListener("wuik-input", heard);
      type(field, "x = 1");
      expect(heard).toHaveBeenCalledOnce();
      expect((heard.mock.calls[0][0] as CustomEvent).detail).toEqual({
        value: "x = 1",
      });
    });

    it("is read only with the readonly attribute, and says so", () => {
      const field = mountField({ label: "S", readonly: "" });
      expect(textarea(field).readOnly).toBe(true);
      expect(part(field, ".hint").textContent).toBe("Read only.");
    });

    it("gives the focus to the textarea with focus()", () => {
      const field = mountField();
      field.focus();
      expect(field.shadowRoot?.activeElement).toBe(textarea(field));
    });

    it("describes itself with its hint, and with the problem when there is one", () => {
      const field = mountField();
      const ids = textarea(field).getAttribute("aria-describedby") ?? "";
      expect(ids.split(" ")).toContain(part(field, ".hint").id);
      field.setProblem({ line: 1, message: "Unexpected }" });
      const withProblem =
        textarea(field).getAttribute("aria-describedby") ?? "";
      expect(withProblem.split(" ")).toContain(part(field, ".problem").id);
    });
  });

  describe("line numbers", () => {
    it("number each line of the text, from 1, and follow it as it grows and shrinks", () => {
      const field = mountField({ label: "S", value: "a\nb" });
      expect(gutterCells(field).map((c) => c.textContent)).toEqual(["1", "2"]);
      type(field, "a\nb\nc\nd");
      expect(gutterCells(field).map((c) => c.textContent)).toEqual([
        "1",
        "2",
        "3",
        "4",
      ]);
      type(field, "");
      expect(gutterCells(field).map((c) => c.textContent)).toEqual(["1"]);
    });

    it("are out of the accessibility tree: the text is what is read", () => {
      const field = mountField();
      expect(part(field, ".gutter").getAttribute("aria-hidden")).toBe("true");
      expect(part(field, ".layer").getAttribute("aria-hidden")).toBe("true");
    });

    it("follow the scrolling of the text, moved by it and not scrolled on their own", () => {
      const field = mountField({ label: "S", value: "a\n".repeat(100) });
      textarea(field).scrollTop = 120;
      textarea(field).scrollLeft = 7;
      textarea(field).dispatchEvent(new Event("scroll"));
      expect(part(field, ".gutter").style.transform).toBe("translateY(-120px)");
      expect(part(field, ".layer").style.transform).toBe(
        "translate(-7px, -120px)",
      );
    });

    it("stay where the text is when they are made again: a new text, a new colouring, a new mark", () => {
      const field = mountField({ label: "S", value: "a\n".repeat(100) });
      textarea(field).scrollTop = 120;
      textarea(field).dispatchEvent(new Event("scroll"));
      type(field, "b\n".repeat(100));
      (field as unknown as { highlight: unknown }).highlight = (
        text: string,
      ) => [{ text }];
      field.setAttribute("marked-line", "5");
      expect(part(field, ".gutter").style.transform).toBe("translateY(-120px)");
      expect(part(field, ".layer").style.transform).toBe(
        "translate(0px, -120px)",
      );
    });
  });

  describe("first-line: a block of a longer file", () => {
    it("numbers the lines from first-line, and follows a change of the attribute", () => {
      const field = mountField({
        label: "S",
        value: "a\nb\nc",
        "first-line": "251",
      });
      expect(gutterCells(field).map((c) => c.textContent)).toEqual([
        "251",
        "252",
        "253",
      ]);
      field.setAttribute("first-line", "10");
      expect(gutterCells(field).map((c) => c.textContent)).toEqual([
        "10",
        "11",
        "12",
      ]);
    });

    it("counts from 1 when first-line is absent or not a whole number from 1", () => {
      for (const bad of ["0", "-3", "x", "2.5", ""]) {
        const field = mountField({
          label: "S",
          value: "a\nb",
          "first-line": bad,
        });
        expect(gutterCells(field).map((c) => c.textContent)).toEqual([
          "1",
          "2",
        ]);
        field.remove();
      }
    });

    it("takes the line of a problem and says it in the file's numbering", () => {
      const field = mountField({
        label: "S",
        value: "a\nb\nc",
        "first-line": "251",
      });
      field.setProblem({ line: 252, message: "Unexpected }" });
      expect(
        gutterCells(field).map((c) => c.classList.contains("is-problem")),
      ).toEqual([false, true, false]);
      expect(part(field, ".problem").textContent).toBe(
        "Line 252: Unexpected }",
      );
    });
  });

  describe("marked-line: the line the field was opened for", () => {
    const band = (field: Element) => part(field, ".mark");

    it("marks the line in the gutter and draws a band behind it, in the file's numbering when first-line is given", () => {
      const field = mountField({
        label: "S",
        value: "a\nb\nc",
        "first-line": "251",
        "marked-line": "252",
      });
      expect(
        gutterCells(field).map((c) => c.classList.contains("is-marked")),
      ).toEqual([false, true, false]);
      expect(band(field)).not.toBeNull();
      expect(band(field).style.top).toContain("* var(--code-line)");
      expect(band(field).getAttribute("aria-hidden")).toBe("true");
    });

    it("is not an error: no alert, no aria-invalid", () => {
      const field = mountField({
        label: "S",
        value: "a\nb",
        "marked-line": "2",
      });
      expect(part(field, ".problem").hidden).toBe(true);
      expect(textarea(field).hasAttribute("aria-invalid")).toBe(false);
    });

    it("marks nothing for a number outside the text, or that is not a whole number from 1, and follows a change of the attribute", () => {
      for (const bad of ["0", "-1", "x", "9", ""]) {
        const field = mountField({
          label: "S",
          value: "a\nb",
          "marked-line": bad,
        });
        expect(band(field)).toBeNull();
        expect(
          gutterCells(field).some((c) => c.classList.contains("is-marked")),
        ).toBe(false);
        field.remove();
      }
      const field = mountField({
        label: "S",
        value: "a\nb\nc",
        "marked-line": "1",
      });
      field.setAttribute("marked-line", "3");
      expect(
        gutterCells(field).map((c) => c.classList.contains("is-marked")),
      ).toEqual([false, false, true]);
      field.removeAttribute("marked-line");
      expect(band(field)).toBeNull();
    });

    it("opens a read only field on the marked line, three lines below the top, and puts the caret at its start", () => {
      vi.spyOn(window, "getComputedStyle").mockReturnValue({
        lineHeight: "20px",
      } as CSSStyleDeclaration);
      const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
      const field = mountField({
        label: "S",
        readonly: "",
        value: lines.join("\n"),
        "marked-line": "20",
      });
      expect(textarea(field).scrollTop).toBe(16 * 20);
      expect(textarea(field).selectionStart).toBe(
        lines.slice(0, 19).join("\n").length + 1,
      );
    });

    it("waits for the field to have a size before it scrolls to the marked line: one set up in a closed dialog has no line height", () => {
      vi.spyOn(window, "getComputedStyle").mockReturnValue({
        lineHeight: "20px",
      } as CSSStyleDeclaration);
      let observed: (() => void) | undefined;
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            observed = callback;
          }
          observe() {}
          disconnect() {}
        },
      );
      const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
      const field = mountField({
        label: "S",
        readonly: "",
        value: lines.join("\n"),
        "marked-line": "20",
      });
      let height = 0;
      Object.defineProperty(textarea(field), "clientHeight", {
        get: () => height,
      });
      expect(textarea(field).scrollTop).toBe(0);
      observed?.();
      expect(textarea(field).scrollTop).toBe(0);
      height = 200;
      observed?.();
      expect(textarea(field).scrollTop).toBe(16 * 20);
      expect(part(field, ".gutter").style.transform).toBe("translateY(-320px)");
      vi.unstubAllGlobals();
    });

    it("leaves a field written in where it is", () => {
      vi.spyOn(window, "getComputedStyle").mockReturnValue({
        lineHeight: "20px",
      } as CSSStyleDeclaration);
      const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
      const field = mountField({
        label: "S",
        value: lines.join("\n"),
        "marked-line": "20",
      });
      expect(textarea(field).scrollTop).toBe(0);
    });
  });

  describe("a read only field opens at its start", () => {
    it("puts the caret and the scroll at the first line when the text is given, and not for a field that is written in", () => {
      const readonly = mountField({ label: "S", readonly: "" });
      readonly.value = "a\nb\nc";
      expect(textarea(readonly).selectionStart).toBe(0);
      expect(textarea(readonly).selectionEnd).toBe(0);
      expect(textarea(readonly).scrollTop).toBe(0);
      const written = mountField({ label: "S" });
      written.value = "a\nb\nc";
      expect(textarea(written).selectionStart).toBe(5);
    });

    it("does the same for a value given as an attribute", () => {
      const field = mountField({ label: "S", readonly: "", value: "a\nb" });
      expect(textarea(field).selectionStart).toBe(0);
      field.setAttribute("value", "x\ny\nz");
      expect(textarea(field).selectionEnd).toBe(0);
    });
  });

  describe("the colouring the app gives", () => {
    const highlight = (text: string) => {
      const tokens: { text: string; type?: string }[] = [];
      for (const piece of text.split(/(#.*|\d+)/)) {
        if (piece === "") continue;
        if (piece.startsWith("#"))
          tokens.push({ text: piece, type: "comment" });
        else if (/^\d+$/.test(piece))
          tokens.push({ text: piece, type: "number" });
        else tokens.push({ text: piece });
      }
      return tokens;
    };
    const spans = (field: Element) =>
      [
        ...(field.shadowRoot?.querySelectorAll(".layer .token") ?? []),
      ] as HTMLElement[];

    it("is drawn in a layer under the text, one span for each coloured token", () => {
      const field = mountField({ label: "S", value: "x = 12 # note" });
      field.highlight = highlight;
      expect(spans(field).map((s) => [s.textContent, s.dataset.type])).toEqual([
        ["12", "number"],
        ["# note", "comment"],
      ]);
      expect(part(field, ".layer").textContent).toBe("x = 12 # note\n");
    });

    it("is drawn again as the text changes", () => {
      const field = mountField({ label: "S", value: "1" });
      field.highlight = highlight;
      type(field, "1 2 3");
      expect(spans(field)).toHaveLength(3);
    });

    it("is plain text without a colouring, and again when it is taken away", () => {
      const field = mountField({ label: "S", value: "x = 1" });
      expect(spans(field)).toHaveLength(0);
      field.highlight = highlight;
      expect(spans(field)).toHaveLength(1);
      field.highlight = null;
      expect(spans(field)).toHaveLength(0);
      expect(part(field, ".layer").textContent).toBe("x = 1\n");
    });

    it("is dropped for a token type the kit does not colour, which stays plain", () => {
      const field = mountField({ label: "S", value: "abc" });
      field.highlight = () => [{ text: "abc", type: "banana" }];
      expect(spans(field)).toHaveLength(0);
      expect(part(field, ".layer").textContent).toBe("abc\n");
    });

    it("falls back to plain text when the tokens do not add up to the text, so the layer never drifts from the caret", () => {
      const field = mountField({ label: "S", value: "abc" });
      field.highlight = () => [{ text: "ab", type: "number" }];
      expect(spans(field)).toHaveLength(0);
      expect(part(field, ".layer").textContent).toBe("abc\n");
    });

    it("falls back to plain text when the colouring throws", () => {
      const field = mountField({ label: "S", value: "abc" });
      field.highlight = () => {
        throw new Error("boom");
      };
      expect(part(field, ".layer").textContent).toBe("abc\n");
    });

    it("puts the text in the layer as text, never as markup", () => {
      const field = mountField({ label: "S", value: "<b>x</b>" });
      field.highlight = (text) => [{ text, type: "string" }];
      expect(part(field, ".layer b")).toBeNull();
      expect(spans(field)[0]?.textContent).toBe("<b>x</b>");
    });

    it("uses the kit's syntax tokens, and keeps comments italic and keywords bold", () => {
      const css = part(mountField(), "style").textContent ?? "";
      for (const name of [
        "comment",
        "string",
        "number",
        "keyword",
        "function",
      ]) {
        expect(css).toContain(`var(--wuik-syntax-${name})`);
      }
      expect(css).toMatch(
        /data-type="comment"\][^{]*{[^}]*font-style:\s*italic/,
      );
      expect(css).toMatch(
        /data-type="keyword"\][^{]*{[^}]*font-weight:\s*var\(--wuik-font-weight-bold\)/,
      );
      expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    });
  });

  describe("the keyboard", () => {
    it("types a tab with Tab, at the caret, and tells the app", () => {
      const field = mountField({ label: "S", value: "ab" });
      const area = textarea(field);
      area.setSelectionRange(1, 1);
      const heard = vi.fn();
      field.addEventListener("wuik-input", heard);
      const event = press(field, "Tab");
      expect(event.defaultPrevented).toBe(true);
      expect(area.value).toBe("a\tb");
      expect(heard).toHaveBeenCalledOnce();
    });

    it("lets the next Tab leave after Escape (the WCAG keyboard trap way out), and traps again on typing", () => {
      const field = mountField({ label: "S", value: "ab" });
      press(field, "Escape");
      const leaving = press(field, "Tab");
      expect(leaving.defaultPrevented).toBe(false);
      expect(textarea(field).value).toBe("ab");
      press(field, "x");
      press(field, "Escape");
      press(field, "a");
      expect(press(field, "Tab").defaultPrevented).toBe(true);
    });

    it("forgets the Escape when the field loses the focus", () => {
      const field = mountField({ label: "S", value: "ab" });
      press(field, "Escape");
      textarea(field).dispatchEvent(new Event("blur"));
      expect(press(field, "Tab").defaultPrevented).toBe(true);
    });

    it("leaves Shift+Tab, a Tab with a modifier and the Tab of a read-only field to the browser", () => {
      const field = mountField({ label: "S", value: "ab" });
      expect(press(field, "Tab", { shiftKey: true }).defaultPrevented).toBe(
        false,
      );
      expect(press(field, "Tab", { ctrlKey: true }).defaultPrevented).toBe(
        false,
      );
      const readOnly = mountField({ label: "S", readonly: "" });
      expect(press(readOnly, "Tab").defaultPrevented).toBe(false);
    });

    it("says what Tab does under the field, how to leave it, in the app's language", () => {
      const field = mountField();
      expect(part(field, ".hint").textContent).toBe(
        "Tab types a tab. Press Escape, then Tab, to leave the field.",
      );
    });
  });

  describe("undo and redo", () => {
    const undo = (
      field: Element,
      init: KeyboardEventInit = { ctrlKey: true },
    ) => press(field, "z", init);

    it("are the app's: wuik-undo is told, and the browser's own undo goes when the app takes it", () => {
      const field = mountField();
      const heard = vi.fn((event: Event) => event.preventDefault());
      field.addEventListener("wuik-undo", heard);
      const event = undo(field);
      expect(heard).toHaveBeenCalledOnce();
      expect(event.defaultPrevented).toBe(true);
    });

    it("are the browser's when no one takes the event", () => {
      const field = mountField();
      const heard = vi.fn();
      field.addEventListener("wuik-undo", heard);
      const event = undo(field);
      expect(heard).toHaveBeenCalledOnce();
      expect(event.defaultPrevented).toBe(false);
    });

    it("send wuik-redo for Ctrl+Y and Ctrl+Shift+Z, and take the Cmd key as Ctrl", () => {
      const field = mountField();
      const heard = vi.fn((event: Event) => event.preventDefault());
      field.addEventListener("wuik-redo", heard);
      press(field, "y", { ctrlKey: true });
      press(field, "z", { ctrlKey: true, shiftKey: true });
      press(field, "Z", { metaKey: true, shiftKey: true });
      expect(heard).toHaveBeenCalledTimes(3);
    });

    it("do not send wuik-undo for a plain z, nor for Alt+Ctrl+Z", () => {
      const field = mountField();
      const heard = vi.fn();
      field.addEventListener("wuik-undo", heard);
      press(field, "z");
      undo(field, { ctrlKey: true, altKey: true });
      expect(heard).not.toHaveBeenCalled();
    });
  });

  describe("a problem", () => {
    it("marks the line in the gutter and says the problem under the field, as an alert", () => {
      const field = mountField({ label: "S", value: "a\nb\nc" });
      field.setProblem({ line: 2, message: "Unexpected }" });
      expect(
        gutterCells(field).map((c) => c.classList.contains("is-problem")),
      ).toEqual([false, true, false]);
      expect(part(field, ".problem").hidden).toBe(false);
      expect(part(field, ".problem").getAttribute("role")).toBe("alert");
      expect(part(field, ".problem").textContent).toBe("Line 2: Unexpected }");
    });

    it("says a problem with no line without marking one", () => {
      const field = mountField({ label: "S", value: "a" });
      field.setProblem({ line: null, message: "Empty script" });
      expect(
        gutterCells(field).some((c) => c.classList.contains("is-problem")),
      ).toBe(false);
      expect(part(field, ".problem").textContent).toBe("Empty script");
    });

    it("says a line that is past the end, marking none", () => {
      const field = mountField({ label: "S", value: "a" });
      field.setProblem({ line: 9, message: "Too far" });
      expect(
        gutterCells(field).some((c) => c.classList.contains("is-problem")),
      ).toBe(false);
      expect(part(field, ".problem").textContent).toBe("Line 9: Too far");
    });

    it("keeps the mark on its line while the text changes, and clears with null", () => {
      const field = mountField({ label: "S", value: "a\nb" });
      field.setProblem({ line: 2, message: "m" });
      type(field, "a\nb\nc");
      expect(gutterCells(field)[1]?.classList.contains("is-problem")).toBe(
        true,
      );
      field.setProblem(null);
      expect(part(field, ".problem").hidden).toBe(true);
      expect(part(field, ".problem").textContent).toBe("");
      expect(
        gutterCells(field).some((c) => c.classList.contains("is-problem")),
      ).toBe(false);
      expect(
        (textarea(field).getAttribute("aria-describedby") ?? "").split(" "),
      ).not.toContain(part(field, ".problem").id);
    });

    it("marks the field invalid for assistive technology while there is a problem", () => {
      const field = mountField();
      field.setProblem({ line: 1, message: "m" });
      expect(textarea(field).getAttribute("aria-invalid")).toBe("true");
      field.setProblem(null);
      expect(textarea(field).hasAttribute("aria-invalid")).toBe(false);
    });
  });
});
