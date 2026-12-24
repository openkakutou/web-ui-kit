import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../tokens/index.css";
import { createThemeController } from "./theme-controller.ts";
import "./theme-switch.ts";

const KEY = "switch-test-theme";

function mountSwitch(attributes: Record<string, string> = {}): HTMLElement {
  const element = document.createElement("wuik-theme-switch");
  element.setAttribute("storage-key", KEY);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  document.body.appendChild(element);
  return element;
}

const buttonOf = (element: HTMLElement) =>
  element.shadowRoot?.querySelector("wuik-button") as HTMLElement;

const nativeButtonOf = (element: HTMLElement) =>
  buttonOf(element).shadowRoot?.querySelector("button") as HTMLButtonElement;

describe("wuik-theme-switch", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute("data-theme", "dark");
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("names the theme it switches to, as the button's text", () => {
    const element = mountSwitch();
    expect(buttonOf(element).textContent).toBe("Switch to light mode");
    document.documentElement.setAttribute("data-theme", "light");
    const other = mountSwitch();
    expect(buttonOf(other).textContent).toBe("Switch to dark mode");
  });

  it("switches the page's theme and remembers it under the storage key on click", () => {
    const element = mountSwitch();
    nativeButtonOf(element).click();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem(KEY)).toBe("light");
    expect(buttonOf(element).textContent).toBe("Switch to dark mode");
  });

  it("refreshes every switch of the page, and a controller's own change", () => {
    const first = mountSwitch();
    const second = mountSwitch();
    nativeButtonOf(first).click();
    expect(buttonOf(second).textContent).toBe("Switch to dark mode");
    createThemeController(KEY).set("dark");
    expect(buttonOf(first).textContent).toBe("Switch to light mode");
  });

  it("shows a short word and keeps the full text as the accessible name when compact", () => {
    const element = mountSwitch({ compact: "" });
    expect(buttonOf(element).textContent).toBe("Light");
    expect(buttonOf(element).getAttribute("aria-label")).toBe(
      "Switch to light mode",
    );
    element.removeAttribute("compact");
    expect(buttonOf(element).textContent).toBe("Switch to light mode");
    expect(buttonOf(element).hasAttribute("aria-label")).toBe(false);
  });

  it("switches without remembering when no storage key is given", () => {
    const element = document.createElement("wuik-theme-switch");
    document.body.appendChild(element);
    nativeButtonOf(element).click();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.length).toBe(0);
  });

  it("stops listening when removed from the page", () => {
    const element = mountSwitch();
    element.remove();
    createThemeController(KEY).set("light");
    expect(buttonOf(element).textContent).toBe("Switch to light mode");
  });

  describe("a data-theme set by something other than the controller", () => {
    const flush = () => Promise.resolve();

    it("follows the attribute when a script or a test changes it after the switch is shown", async () => {
      const element = mountSwitch();
      expect(buttonOf(element).textContent).toBe("Switch to light mode");
      document.documentElement.setAttribute("data-theme", "light");
      await flush();
      expect(buttonOf(element).textContent).toBe("Switch to dark mode");
      document.documentElement.setAttribute("data-theme", "dark");
      await flush();
      expect(buttonOf(element).textContent).toBe("Switch to light mode");
    });

    it("reads dark when the attribute is removed", async () => {
      document.documentElement.setAttribute("data-theme", "light");
      const element = mountSwitch();
      expect(buttonOf(element).textContent).toBe("Switch to dark mode");
      document.documentElement.removeAttribute("data-theme");
      await flush();
      expect(buttonOf(element).textContent).toBe("Switch to light mode");
    });

    it("reads the attribute when it is shown, whatever set it before", () => {
      document.documentElement.setAttribute("data-theme", "light");
      expect(buttonOf(mountSwitch()).textContent).toBe("Switch to dark mode");
    });

    it("shows the theme the page ends with when the attribute changes between the first paint and the connection of the switch", async () => {
      const element = document.createElement("wuik-theme-switch");
      document.documentElement.setAttribute("data-theme", "light");
      document.body.appendChild(element);
      document.documentElement.setAttribute("data-theme", "dark");
      await flush();
      expect(buttonOf(element).textContent).toBe("Switch to light mode");
    });

    it("stops watching once removed, and watches again when added back", async () => {
      const element = mountSwitch();
      element.remove();
      document.documentElement.setAttribute("data-theme", "light");
      await flush();
      expect(buttonOf(element).textContent).toBe("Switch to light mode");
      document.body.appendChild(element);
      expect(buttonOf(element).textContent).toBe("Switch to dark mode");
      document.documentElement.setAttribute("data-theme", "dark");
      await flush();
      expect(buttonOf(element).textContent).toBe("Switch to light mode");
    });
  });
});
