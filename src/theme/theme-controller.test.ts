import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThemeController } from "./theme-controller.ts";

const KEY = "my-app-theme";

function systemPrefers(scheme: "light" | "dark" | "none"): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === `(prefers-color-scheme: ${scheme})`,
    media: query,
  }));
}

const rootTheme = () => document.documentElement.getAttribute("data-theme");

describe("createThemeController", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    systemPrefers("none");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("start", () => {
    it("sets data-theme at once, to the remembered choice", () => {
      window.localStorage.setItem(KEY, "light");
      systemPrefers("dark");
      createThemeController(KEY).start();
      expect(rootTheme()).toBe("light");
    });

    it("follows the system when nothing is remembered", () => {
      systemPrefers("light");
      createThemeController(KEY).start();
      expect(rootTheme()).toBe("light");
    });

    it("is dark when nothing is remembered and the system says nothing", () => {
      createThemeController(KEY).start();
      expect(rootTheme()).toBe("dark");
    });

    it("is dark when the page cannot ask the system", () => {
      vi.stubGlobal("matchMedia", undefined);
      createThemeController(KEY).start();
      expect(rootTheme()).toBe("dark");
    });

    it("ignores a remembered value that is neither light nor dark", () => {
      window.localStorage.setItem(KEY, "sepia");
      systemPrefers("light");
      createThemeController(KEY).start();
      expect(rootTheme()).toBe("light");
    });

    it("works when the storage refuses to be read", () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      systemPrefers("light");
      createThemeController(KEY).start();
      expect(rootTheme()).toBe("light");
    });

    it("does not remember the starting theme", () => {
      systemPrefers("light");
      createThemeController(KEY).start();
      expect(window.localStorage.getItem(KEY)).toBeNull();
    });
  });

  describe("current", () => {
    it("reads the page's data-theme, dark unless it says light", () => {
      const controller = createThemeController(KEY);
      expect(controller.current()).toBe("dark");
      document.documentElement.setAttribute("data-theme", "light");
      expect(controller.current()).toBe("light");
      document.documentElement.setAttribute("data-theme", "nonsense");
      expect(controller.current()).toBe("dark");
    });
  });

  describe("set and toggle", () => {
    it("changes data-theme and remembers the choice under the app's key", () => {
      const controller = createThemeController(KEY);
      controller.set("light");
      expect(rootTheme()).toBe("light");
      expect(window.localStorage.getItem(KEY)).toBe("light");
    });

    it("switches between dark and light", () => {
      const controller = createThemeController(KEY);
      controller.start();
      controller.toggle();
      expect(rootTheme()).toBe("light");
      controller.toggle();
      expect(rootTheme()).toBe("dark");
      expect(window.localStorage.getItem(KEY)).toBe("dark");
    });

    it("remembers nothing without a storage key", () => {
      const controller = createThemeController();
      controller.set("light");
      expect(rootTheme()).toBe("light");
      expect(window.localStorage.length).toBe(0);
    });

    it("still changes the theme when the storage refuses to be written", () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      createThemeController(KEY).set("light");
      expect(rootTheme()).toBe("light");
    });
  });

  describe("onChange", () => {
    it("tells every controller of the page, with the new theme", () => {
      const first = createThemeController(KEY);
      const second = createThemeController(KEY);
      const heard: string[] = [];
      second.onChange((theme) => heard.push(theme));
      first.set("light");
      first.set("dark");
      expect(heard).toEqual(["light", "dark"]);
    });

    it("stops telling once unsubscribed", () => {
      const controller = createThemeController(KEY);
      const listener = vi.fn();
      const stop = controller.onChange(listener);
      stop();
      controller.set("light");
      expect(listener).not.toHaveBeenCalled();
    });
  });
});
