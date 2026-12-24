import { afterEach, describe, expect, it } from "vitest";
import "./button.ts";
import "./text-input.ts";
import { focusableElementsIn } from "./focusable.ts";

/** A custom element whose shadow root holds a button and a wuik-button, with a slot between them. */
class FakePicker extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `
      <button id="first-in-picker" type="button">first</button>
      <slot></slot>
      <wuik-button id="last-in-picker">last</wuik-button>`;
  }
}
if (!customElements.get("fake-picker")) {
  customElements.define("fake-picker", FakePicker);
}

function mount(html: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = html;
  document.body.appendChild(root);
  return root;
}

/** What each element is called: its id, inside a shadow root its tag and class. */
function names(elements: HTMLElement[]): string[] {
  return elements.map((el) => {
    const root = el.getRootNode();
    if (!(root instanceof ShadowRoot)) {
      return el.id;
    }
    if (!root.host.tagName.startsWith("WUIK-")) {
      return el.id;
    }
    return `${root.host.id}>${el.tagName.toLowerCase()}`;
  });
}

describe("focusableElementsIn", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("lists native controls in reading order", () => {
    const root = mount(
      '<button id="a">A</button><input id="b" /><a id="c" href="#">C</a><select id="d"></select><textarea id="e"></textarea>',
    );
    expect(names(focusableElementsIn(root))).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("leaves out disabled, hidden, tabindex -1, a link with no href and a hidden input", () => {
    const root = mount(`
      <button id="ok">ok</button>
      <button id="disabled" disabled>x</button>
      <button id="tabindex" tabindex="-1">x</button>
      <div hidden><button id="inside-hidden">x</button></div>
      <button id="hidden" hidden>x</button>
      <a id="no-href">x</a>
      <input id="type-hidden" type="hidden" />
      <fieldset disabled><input id="in-fieldset" /></fieldset>`);
    expect(names(focusableElementsIn(root))).toEqual(["ok"]);
  });

  it("goes inside a kit component to the control of its shadow root", () => {
    const root = mount(
      '<wuik-button id="one">One</wuik-button><wuik-text-input id="two" label="Two"></wuik-text-input>',
    );
    expect(names(focusableElementsIn(root))).toEqual([
      "one>button",
      "two>input",
    ]);
  });

  it("leaves out a kit button that is disabled or hidden", () => {
    const root = mount(
      '<wuik-button id="a">A</wuik-button><wuik-button id="b" disabled>B</wuik-button><wuik-button id="c" hidden>C</wuik-button>',
    );
    expect(names(focusableElementsIn(root))).toEqual(["a>button"]);
  });

  it("leaves out the clear button of a search while it is empty, and takes it once there is text", () => {
    const root = mount(
      '<wuik-text-input id="s" type="search" label="Find"></wuik-text-input>',
    );
    expect(names(focusableElementsIn(root))).toEqual(["s>input"]);
    root.querySelector("wuik-text-input")?.setAttribute("value", "walk");
    expect(names(focusableElementsIn(root))).toEqual(["s>input", "s>button"]);
  });

  it("puts the slotted content where the slot is, between the shadow controls, and never twice", () => {
    const root = mount(
      '<button id="before">b</button><fake-picker id="p"><button id="slotted">s</button></fake-picker><button id="after">a</button>',
    );
    expect(names(focusableElementsIn(root))).toEqual([
      "before",
      "first-in-picker",
      "slotted",
      "last-in-picker>button",
      "after",
    ]);
  });

  it("goes down through nested shadow roots", () => {
    const root = mount('<fake-picker id="outer"></fake-picker>');
    const ids = focusableElementsIn(root).map(
      (el) => (el.getRootNode() as ShadowRoot).host.id || el.id,
    );
    expect(ids).toEqual(["outer", "last-in-picker"]);
    const inner = focusableElementsIn(root)[1];
    expect(inner.tagName).toBe("BUTTON");
    expect((inner.getRootNode() as ShadowRoot).host.tagName).toBe(
      "WUIK-BUTTON",
    );
  });

  it("shows the fallback content of a slot nothing is slotted into", () => {
    class WithFallback extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: "open" }).innerHTML =
          '<slot><button id="fallback">f</button></slot>';
      }
    }
    customElements.define("with-fallback", WithFallback);
    const root = mount('<with-fallback id="w"></with-fallback>');
    expect(names(focusableElementsIn(root))).toEqual(["fallback"]);
  });

  it("is empty for an element with nothing to focus", () => {
    expect(focusableElementsIn(mount("<p>text</p>"))).toEqual([]);
  });
});
