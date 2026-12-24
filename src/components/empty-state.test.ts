import { afterEach, describe, expect, it } from "vitest";
import "../tokens/index.css";
import "./empty-state.ts";

function mountEmptyState(
  attributes: Record<string, string> = {},
  innerHTML = "",
): HTMLElement {
  const element = document.createElement("wuik-empty-state");
  element.innerHTML = innerHTML;
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  document.body.appendChild(element);
  return element;
}

const part = (host: Element, selector: string) =>
  host.shadowRoot?.querySelector(selector) as HTMLElement;

describe("wuik-empty-state", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows a title and a description from its attributes", () => {
    const host = mountEmptyState({
      heading: "No frames yet",
      description: "Add one to start the animation.",
    });
    expect(part(host, ".heading").textContent).toBe("No frames yet");
    expect(part(host, ".description").textContent).toContain(
      "Add one to start the animation.",
    );
    expect(part(host, ".heading").hidden).toBe(false);
    expect(part(host, ".description").hidden).toBe(false);
  });

  it("hides the title and the description it has no text for", () => {
    const host = mountEmptyState();
    expect(part(host, ".heading").hidden).toBe(true);
    expect(part(host, ".description").hidden).toBe(true);
  });

  it("takes slotted content as the description, over the attribute", () => {
    const host = mountEmptyState(
      { description: "From the attribute." },
      "<span>From the slot, with <b>markup</b>.</span>",
    );
    const slot = part(host, ".description slot") as HTMLSlotElement;
    expect(slot.assignedNodes().length).toBe(1);
    expect(part(host, ".description").textContent).not.toContain(
      "From the attribute.",
    );
  });

  it("ignores the whitespace between its children when it looks for a slotted description", () => {
    const host = mountEmptyState(
      { description: "From the attribute." },
      '\n  <span slot="icon">◇</span>\n  <button slot="actions">Add</button>\n',
    );
    expect(part(host, ".description").hidden).toBe(false);
    expect(part(host, ".description").textContent).toContain(
      "From the attribute.",
    );
  });

  it("has an icon slot and an actions slot, and hides the actions row until something is in it", async () => {
    const host = mountEmptyState({ heading: "Nothing loaded" });
    expect(part(host, 'slot[name="icon"]')).not.toBeNull();
    expect(part(host, 'slot[name="actions"]')).not.toBeNull();
    expect(part(host, ".actions").hidden).toBe(true);
    host.insertAdjacentHTML(
      "beforeend",
      '<button slot="actions">Open a character</button>',
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(part(host, ".actions").hidden).toBe(false);
  });

  it("is plain text, not a heading of the page's outline, unless heading-level says so", () => {
    const host = mountEmptyState({ heading: "No frames yet" });
    expect(part(host, ".heading").hasAttribute("role")).toBe(false);
    host.setAttribute("heading-level", "3");
    expect(part(host, ".heading").getAttribute("role")).toBe("heading");
    expect(part(host, ".heading").getAttribute("aria-level")).toBe("3");
    host.setAttribute("heading-level", "9");
    expect(part(host, ".heading").getAttribute("aria-level")).toBe("2");
    host.removeAttribute("heading-level");
    expect(part(host, ".heading").hasAttribute("role")).toBe(false);
  });

  it("follows its attributes as they change", () => {
    const host = mountEmptyState({ heading: "A" });
    host.setAttribute("heading", "B");
    expect(part(host, ".heading").textContent).toBe("B");
    host.removeAttribute("heading");
    expect(part(host, ".heading").hidden).toBe(true);
  });

  it("is quiet: tokens only, muted description, and centred", () => {
    const css = host2css();
    expect(css).toContain("var(--wuik-color-text-muted)");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).toMatch(/text-align:\s*center/);
    expect(css).toMatch(/:host\(\[hidden\]\)\s*{[^}]*display:\s*none/);
  });

  function host2css(): string {
    return (
      mountEmptyState().shadowRoot?.querySelector("style")?.textContent ?? ""
    );
  }
});
