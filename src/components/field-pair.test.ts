import { afterEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./field-pair.ts";

type FieldPairElement = HTMLElement & {
  first: string;
  second: string;
  focus(): void;
};

function mountPair(attributes: Record<string, string> = { label: "Position" }) {
  const pair = document.createElement("wuik-field-pair") as FieldPairElement;
  for (const [name, value] of Object.entries(attributes)) {
    pair.setAttribute(name, value);
  }
  document.body.appendChild(pair);
  return pair;
}

const boxes = (pair: Element) =>
  [
    ...(pair.shadowRoot?.querySelectorAll("wuik-text-input") ?? []),
  ] as HTMLElement[];
const nativeOf = (box: Element) =>
  box.shadowRoot?.querySelector("input") as HTMLInputElement;

function edit(
  box: HTMLElement,
  value: string,
  name: "wuik-input" | "wuik-change",
) {
  nativeOf(box).value = value;
  nativeOf(box).dispatchEvent(
    new Event(name === "wuik-input" ? "input" : "change", { bubbles: true }),
  );
}

describe("wuik-field-pair", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("is a group named by label, holding two short compact number boxes", () => {
    const pair = mountPair({ label: "Position" });
    const group = pair.shadowRoot?.querySelector(
      '[role="group"]',
    ) as HTMLElement;
    expect(group.getAttribute("aria-label")).toBe("Position");
    expect(boxes(pair)).toHaveLength(2);
    for (const box of boxes(pair)) {
      expect(box.hasAttribute("compact")).toBe(true);
      expect(box.getAttribute("type")).toBe("number");
    }
  });

  it("names the boxes X and Y by default, by their captions, which it draws beside them", () => {
    const pair = mountPair();
    expect(boxes(pair).map((b) => b.getAttribute("aria-label"))).toEqual([
      "X",
      "Y",
    ]);
    const captions = [...(pair.shadowRoot?.querySelectorAll(".caption") ?? [])];
    expect(captions.map((c) => c.textContent)).toEqual(["X", "Y"]);
    for (const caption of captions) {
      expect(caption.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("takes other captions, for a range from and to", () => {
    const pair = mountPair({
      label: "Range",
      "first-label": "from",
      "second-label": "to",
    });
    expect(boxes(pair).map((b) => b.getAttribute("aria-label"))).toEqual([
      "from",
      "to",
    ]);
    pair.setAttribute("second-label", "until");
    expect(boxes(pair)[1]?.getAttribute("aria-label")).toBe("until");
  });

  it("shows the label as text too, which the group is named by", () => {
    const pair = mountPair({ label: "Position" });
    expect(pair.shadowRoot?.querySelector(".name")?.textContent).toBe(
      "Position",
    );
  });

  it("warns, and makes up no name, when it has no label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const pair = mountPair({});
    expect(warn).toHaveBeenCalledOnce();
    expect(
      pair.shadowRoot
        ?.querySelector('[role="group"]')
        ?.hasAttribute("aria-label"),
    ).toBe(false);
  });

  describe("the values", () => {
    it("are the first and second attributes, read and written as first and second", () => {
      const pair = mountPair({ label: "P", first: "10", second: "-4" });
      expect(nativeOf(boxes(pair)[0] as HTMLElement).value).toBe("10");
      expect(nativeOf(boxes(pair)[1] as HTMLElement).value).toBe("-4");
      pair.first = "12";
      pair.second = "0";
      expect(pair.first).toBe("12");
      expect(pair.second).toBe("0");
      expect(nativeOf(boxes(pair)[0] as HTMLElement).value).toBe("12");
    });

    it("tell the app with wuik-input as a box is typed in, and with wuik-change when it is left, both values each time", () => {
      const pair = mountPair({ label: "P", first: "1", second: "2" });
      const input = vi.fn();
      const change = vi.fn();
      pair.addEventListener("wuik-input", input);
      pair.addEventListener("wuik-change", change);
      edit(boxes(pair)[0] as HTMLElement, "5", "wuik-input");
      edit(boxes(pair)[1] as HTMLElement, "9", "wuik-change");
      expect((input.mock.calls[0][0] as CustomEvent).detail).toEqual({
        first: "5",
        second: "2",
      });
      expect((change.mock.calls[0][0] as CustomEvent).detail).toEqual({
        first: "5",
        second: "9",
      });
      expect(pair.first).toBe("5");
      expect(pair.second).toBe("9");
    });

    it("send one event of the pair, not the boxes' own as well", () => {
      const pair = mountPair({ label: "P" });
      const heard = vi.fn();
      document.body.addEventListener("wuik-change", heard);
      edit(boxes(pair)[0] as HTMLElement, "5", "wuik-change");
      expect(heard).toHaveBeenCalledTimes(1);
      expect((heard.mock.calls[0][0] as CustomEvent).target).toBe(pair);
      document.body.removeEventListener("wuik-change", heard);
    });
  });

  describe("what it hands to its boxes", () => {
    it("min, max and step, to both", () => {
      const pair = mountPair({ label: "P", min: "0", max: "99", step: "1" });
      for (const box of boxes(pair)) {
        expect(box.getAttribute("min")).toBe("0");
        expect(box.getAttribute("max")).toBe("99");
        expect(box.getAttribute("step")).toBe("1");
      }
      pair.removeAttribute("max");
      expect(boxes(pair)[0]?.hasAttribute("max")).toBe(false);
    });

    it("disabled, to both", () => {
      const pair = mountPair({ label: "P", disabled: "" });
      for (const box of boxes(pair))
        expect(box.hasAttribute("disabled")).toBe(true);
      pair.removeAttribute("disabled");
      expect(boxes(pair)[0]?.hasAttribute("disabled")).toBe(false);
    });

    it("an error: said once by the pair, both boxes outlined and none says it again", () => {
      const pair = mountPair({ label: "P", error: "From is after to." });
      const message = pair.shadowRoot?.querySelector(".error") as HTMLElement;
      expect(message.textContent).toBe("From is after to.");
      expect(message.hidden).toBe(false);
      for (const box of boxes(pair)) {
        expect(box.hasAttribute("invalid")).toBe(true);
        expect(box.hasAttribute("error")).toBe(false);
      }
      const group = pair.shadowRoot?.querySelector(
        '[role="group"]',
      ) as HTMLElement;
      expect(group.getAttribute("aria-describedby")).toBe(message.id);
      pair.removeAttribute("error");
      expect(message.hidden).toBe(true);
      expect(boxes(pair)[1]?.hasAttribute("invalid")).toBe(false);
      expect(group.hasAttribute("aria-describedby")).toBe(false);
    });
  });

  it("gives the focus to the first box with focus()", () => {
    const pair = mountPair();
    pair.focus();
    const first = boxes(pair)[0] as HTMLElement;
    expect(pair.shadowRoot?.activeElement).toBe(first);
    expect(first.shadowRoot?.activeElement).toBe(nativeOf(first));
  });

  it("keeps the boxes short and on one row, with a width an app can set", () => {
    const css =
      mountPair().shadowRoot?.querySelector("style")?.textContent ?? "";
    expect(css).toMatch(/\.row\s*{[^}]*display:\s*flex/);
    expect(css).toContain("var(--wuik-field-pair-box-width, 4.5rem)");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
