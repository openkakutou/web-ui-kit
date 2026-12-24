import { afterEach, describe, expect, it, vi } from "vitest";
import { attachTemplate } from "./shadow-template.ts";

function templateWithStyle(): HTMLTemplateElement {
  const template = document.createElement("template");
  template.innerHTML = "<style>:host { color: red; }</style><p>text</p>";
  return template;
}

function host(): HTMLElement {
  return document.createElement("div");
}

describe("attachTemplate", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives each instance its own <style> where constructed stylesheets do not exist", () => {
    const template = templateWithStyle();
    const first = attachTemplate(host(), template);
    const second = attachTemplate(host(), template);
    expect(first.querySelector("style")?.textContent).toContain("color: red");
    expect(second.querySelector("style")).not.toBeNull();
    expect(first.querySelector("p")?.textContent).toBe("text");
  });

  describe("where constructed stylesheets exist", () => {
    function stubSheets() {
      const made: { css: string }[] = [];
      class FakeSheet {
        css = "";
        replaceSync(css: string) {
          this.css = css;
          made.push(this);
        }
      }
      vi.stubGlobal("CSSStyleSheet", FakeSheet);
      Object.defineProperty(Document.prototype, "adoptedStyleSheets", {
        value: [],
        configurable: true,
      });
      Object.defineProperty(ShadowRoot.prototype, "adoptedStyleSheets", {
        value: undefined,
        writable: true,
        configurable: true,
      });
      return made;
    }

    afterEach(() => {
      Reflect.deleteProperty(Document.prototype, "adoptedStyleSheets");
      Reflect.deleteProperty(ShadowRoot.prototype, "adoptedStyleSheets");
    });

    it("makes one stylesheet of the template for all its instances, and leaves no <style> in them", () => {
      const made = stubSheets();
      const template = templateWithStyle();
      const first = attachTemplate(host(), template);
      const second = attachTemplate(host(), template);
      expect(made).toHaveLength(1);
      expect(made[0]?.css).toContain("color: red");
      expect(first.querySelector("style")).toBeNull();
      expect(second.querySelector("style")).toBeNull();
      expect(
        (first as unknown as { adoptedStyleSheets: unknown[] })
          .adoptedStyleSheets[0],
      ).toBe(
        (second as unknown as { adoptedStyleSheets: unknown[] })
          .adoptedStyleSheets[0],
      );
    });

    it("keeps the <style> when the browser refuses the stylesheet", () => {
      stubSheets();
      vi.stubGlobal(
        "CSSStyleSheet",
        class {
          replaceSync(): void {
            throw new Error("unsupported");
          }
        },
      );
      const shadow = attachTemplate(host(), templateWithStyle());
      expect(shadow.querySelector("style")).not.toBeNull();
    });
  });

  it("passes the shadow root's options on", () => {
    const element = host();
    const attach = vi.spyOn(element, "attachShadow");
    attachTemplate(element, templateWithStyle(), { delegatesFocus: true });
    expect(attach).toHaveBeenCalledWith({ mode: "open", delegatesFocus: true });
  });
});
