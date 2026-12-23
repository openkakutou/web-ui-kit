import { afterEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./tag.ts";

function mountTag(
  attributes: Record<string, string> = {},
  label = "kfm.sff",
): HTMLElement {
  const tag = document.createElement("wuik-tag");
  for (const [name, value] of Object.entries(attributes)) {
    tag.setAttribute(name, value);
  }
  tag.textContent = label;
  document.body.appendChild(tag);
  return tag;
}

const inner = (host: Element) =>
  host.shadowRoot?.querySelector(".tag") as HTMLElement;

describe("wuik-tag", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("is plain text, not a control, by default", () => {
    const host = mountTag();
    expect(inner(host).tagName).toBe("SPAN");
    expect(host.shadowRoot?.querySelector("button")).toBeNull();
    expect(inner(host).querySelector("slot")).not.toBeNull();
  });

  it("is a real button with the interactive attribute, and its click reaches the host's listeners", () => {
    const host = mountTag({ interactive: "" });
    const listener = vi.fn();
    host.addEventListener("click", listener);
    const button = inner(host) as HTMLButtonElement;
    expect(button.tagName).toBe("BUTTON");
    expect(button.type).toBe("button");
    button.click();
    expect(listener).toHaveBeenCalledOnce();
  });

  it("disables the native button and swallows clicks when interactive and disabled", () => {
    const host = mountTag({ interactive: "", disabled: "" });
    const listener = vi.fn();
    host.addEventListener("click", listener);
    const button = inner(host) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    button.click();
    expect(listener).not.toHaveBeenCalled();
  });

  it("shows a non-interactive tag as disabled without turning it into a control", () => {
    const host = mountTag({ disabled: "" });
    expect(inner(host).tagName).toBe("SPAN");
    expect(inner(host).classList.contains("is-disabled")).toBe(true);
  });

  it("marks a disabled interactive tag with the same visible state", () => {
    const host = mountTag({ interactive: "", disabled: "" });
    expect(inner(host).classList.contains("is-disabled")).toBe(true);
  });

  it("swaps between text and button live and keeps the label", () => {
    const host = mountTag();
    host.setAttribute("interactive", "");
    expect(inner(host).tagName).toBe("BUTTON");
    expect(inner(host).querySelector("slot")).not.toBeNull();
    host.removeAttribute("interactive");
    expect(inner(host).tagName).toBe("SPAN");
    expect(inner(host).querySelector("slot")).not.toBeNull();
    expect(host.shadowRoot?.querySelectorAll(".tag")).toHaveLength(1);
  });

  it("re-enables a tag when disabled is removed (edge case)", () => {
    const host = mountTag({ interactive: "", disabled: "" });
    host.removeAttribute("disabled");
    expect((inner(host) as HTMLButtonElement).disabled).toBe(false);
    expect(inner(host).classList.contains("is-disabled")).toBe(false);
  });

  describe("styling (verified structurally — see decision 006)", () => {
    const style = () =>
      mountTag().shadowRoot?.querySelector("style")?.textContent ?? "";

    it("uses tokens only, never a literal colour", () => {
      expect(style()).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(style()).toContain("var(--wuik-color-border-control)");
    });

    it("shows the disabled state by more than colour: a dotted underline", () => {
      expect(style()).toMatch(/\.tag\.is-disabled[^}]*dotted/);
    });

    it("keeps a visible focus ring on the interactive tag", () => {
      expect(style()).toContain("button.tag:focus-visible");
      expect(style()).toContain("var(--wuik-color-focus)");
    });

    it("is not shown while hidden", () => {
      expect(style()).toContain(":host([hidden])");
    });
  });
});
