import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initI18n } from "../i18n/i18n.ts";
import "../tokens/index.css";
import "./file-drop-zone.ts";

function hostStyleText(element: Element): string {
  return element.shadowRoot?.querySelector("style")?.textContent ?? "";
}

function mountDropZone(attributes: Record<string, string> = {}): HTMLElement {
  const zone = document.createElement("wuik-file-drop-zone");
  for (const [name, value] of Object.entries(attributes)) {
    zone.setAttribute(name, value);
  }
  document.body.appendChild(zone);
  return zone;
}

function makeFile(name: string, type: string): File {
  return new File(["content"], name, { type });
}

/** jsdom's DragEvent does not implement DataTransfer, so it is stubbed directly. */
function dispatchDrop(zone: Element, files: File[]): void {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", {
    value: { files },
  });
  zone.shadowRoot?.querySelector('[role="button"]')?.dispatchEvent(event);
}

describe("wuik-file-drop-zone", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("is keyboard-operable: focusing it and pressing Enter opens the file picker with no drag involved", () => {
    const zone = mountDropZone();
    const zoneButton = zone.shadowRoot?.querySelector(
      '[role="button"]',
    ) as HTMLElement;
    const input = zone.shadowRoot?.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    zoneButton.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );

    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("opens the file picker on Space as well as Enter", () => {
    const zone = mountDropZone();
    const zoneButton = zone.shadowRoot?.querySelector(
      '[role="button"]',
    ) as HTMLElement;
    const input = zone.shadowRoot?.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    zoneButton.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true }),
    );

    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("emits wuik-files-selected with the accepted files when a matching file is dropped", () => {
    const zone = mountDropZone({ accept: ".png" });
    const handler = vi.fn();
    zone.addEventListener("wuik-files-selected", handler);

    dispatchDrop(zone, [makeFile("photo.png", "image/png")]);

    expect(handler).toHaveBeenCalledOnce();
    const detail = (handler.mock.calls[0][0] as CustomEvent).detail;
    expect(detail.files).toHaveLength(1);
    expect(detail.files[0].name).toBe("photo.png");
  });

  it("shows a visible rejected state and does not emit an event when the dropped file does not match accept (edge case)", () => {
    const zone = mountDropZone({ accept: ".png" });
    const handler = vi.fn();
    zone.addEventListener("wuik-files-selected", handler);

    dispatchDrop(zone, [makeFile("document.pdf", "application/pdf")]);

    expect(handler).not.toHaveBeenCalled();
    const wrapper = zone.shadowRoot?.querySelector(".zone") as HTMLElement;
    expect(wrapper.classList.contains("is-rejected")).toBe(true);
    const status = zone.shadowRoot?.querySelector(
      '[role="status"]',
    ) as HTMLElement;
    expect(status.textContent).toMatch(/rejected/i);
  });

  it("keeps only the first file when multiple is not set, and emits it (edge case)", () => {
    const zone = mountDropZone();
    const handler = vi.fn();
    zone.addEventListener("wuik-files-selected", handler);

    dispatchDrop(zone, [
      makeFile("one.txt", "text/plain"),
      makeFile("two.txt", "text/plain"),
    ]);

    const detail = (handler.mock.calls[0][0] as CustomEvent).detail;
    expect(detail.files).toHaveLength(1);
    expect(detail.files[0].name).toBe("one.txt");
  });

  it("keeps every accepted file when multiple is set", () => {
    const zone = mountDropZone({ multiple: "" });
    const handler = vi.fn();
    zone.addEventListener("wuik-files-selected", handler);

    dispatchDrop(zone, [
      makeFile("one.txt", "text/plain"),
      makeFile("two.txt", "text/plain"),
    ]);

    const detail = (handler.mock.calls[0][0] as CustomEvent).detail;
    expect(detail.files).toHaveLength(2);
  });

  it("does not throw when a drop carries no files at all (error path)", () => {
    const zone = mountDropZone();
    expect(() => dispatchDrop(zone, [])).not.toThrow();
  });

  it("ignores drops and keyboard activation entirely while disabled (error path)", () => {
    const zone = mountDropZone({ disabled: "" });
    const handler = vi.fn();
    zone.addEventListener("wuik-files-selected", handler);
    const zoneButton = zone.shadowRoot?.querySelector(
      '[role="button"]',
    ) as HTMLElement;
    const input = zone.shadowRoot?.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    expect(zoneButton.getAttribute("tabindex")).toBe("-1");
    expect(zoneButton.getAttribute("aria-disabled")).toBe("true");

    zoneButton.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    dispatchDrop(zone, [makeFile("photo.png", "image/png")]);

    expect(clickSpy).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
  });

  it("is a focusable, real interactive element by default", () => {
    const zone = mountDropZone();
    const zoneButton = zone.shadowRoot?.querySelector(
      '[role="button"]',
    ) as HTMLElement;
    expect(zoneButton.getAttribute("tabindex")).toBe("0");
  });

  describe("token-based styling (verified structurally — see decision 006)", () => {
    it("references the danger color token for the rejected state", () => {
      const zone = mountDropZone();
      const css = hostStyleText(zone);
      expect(css).toContain("--wuik-color-error");
    });

    it("references the accent color token for the drag-over state", () => {
      const zone = mountDropZone();
      const css = hostStyleText(zone);
      expect(css).toContain("--wuik-color-primary");
    });

    it("references the focus ring token", () => {
      const zone = mountDropZone();
      const css = hostStyleText(zone);
      expect(css).toContain("--wuik-color-focus");
    });

    it("never hardcodes a literal color", () => {
      const zone = mountDropZone();
      const css = hostStyleText(zone);
      expect(css).not.toMatch(/#[0-9a-f]{3,8}/i);
    });
  });
});

describe("wuik-file-drop-zone — selection status and localization", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  function statusText(zone: Element): string {
    return (zone.shadowRoot?.querySelector('[role="status"]') as HTMLElement)
      .textContent as string;
  }

  function promptText(zone: Element): string {
    return (zone.shadowRoot?.querySelector(".default-prompt") as HTMLElement)
      .textContent as string;
  }

  it("names the accepted files in a persistent status line", () => {
    const zone = mountDropZone({ multiple: "" });
    dispatchDrop(zone, [
      makeFile("kfm.sff", "application/octet-stream"),
      makeFile("kfm.air", "text/plain"),
    ]);
    expect(statusText(zone)).toBe("Selected: kfm.sff, kfm.air");
  });

  it("reports rejected and accepted files together (edge case)", () => {
    const zone = mountDropZone({ accept: ".png", multiple: "" });
    dispatchDrop(zone, [
      makeFile("a.png", "image/png"),
      makeFile("b.pdf", "application/pdf"),
    ]);
    expect(statusText(zone)).toBe(
      "Rejected, type not accepted: b.pdf Selected: a.png",
    );
  });

  it("shows the default prompt in the active locale, live on a locale switch", async () => {
    const instance = await initI18n({
      namespace: "demo-app",
      resources: { en: {}, fr: {} },
    });
    await instance.changeLanguage("en");
    const zone = mountDropZone();
    expect(promptText(zone)).toBe(
      "Drag and drop files here, or click to browse",
    );

    await instance.changeLanguage("fr");
    expect(promptText(zone)).toBe(
      "Déposez des fichiers ici, ou cliquez pour parcourir",
    );
    await instance.changeLanguage("en");
  });

  it("re-translates an existing status without losing the selection (edge case)", async () => {
    const instance = await initI18n({
      namespace: "demo-app",
      resources: { en: {}, fr: {} },
    });
    await instance.changeLanguage("en");
    const zone = mountDropZone();
    dispatchDrop(zone, [makeFile("kfm.sff", "application/octet-stream")]);
    await instance.changeLanguage("fr");
    expect(statusText(zone)).toBe("Sélectionné : kfm.sff");
    await instance.changeLanguage("en");
  });

  it("clears the status when an empty selection arrives (error path)", () => {
    const zone = mountDropZone();
    dispatchDrop(zone, [makeFile("kfm.sff", "application/octet-stream")]);
    dispatchDrop(zone, []);
    expect(statusText(zone)).toBe("");
  });

  describe("directory mode", () => {
    function pickerInput(zone: Element): HTMLInputElement {
      return zone.shadowRoot?.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
    }

    function dropEntries(zone: Element, items: unknown[]): void {
      const event = new Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", {
        value: { files: [], items },
      });
      zone.shadowRoot?.querySelector('[role="button"]')?.dispatchEvent(event);
    }

    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    it("makes the native picker select a folder", () => {
      expect(
        pickerInput(mountDropZone({ directory: "" })).webkitdirectory,
      ).toBe(true);
      expect(pickerInput(mountDropZone()).webkitdirectory).toBe(false);
    });

    it("emits every file of a dropped folder with its relative path, ignoring accept", async () => {
      const zone = mountDropZone({ directory: "", accept: ".png" });
      const listener = vi.fn();
      zone.addEventListener("wuik-files-selected", listener);
      const file = new File(["x"], "hero.def");
      dropEntries(zone, [
        {
          webkitGetAsEntry: () => ({
            isFile: true,
            isDirectory: false,
            fullPath: "/hero/hero.def",
            file: (ok: (f: File) => void) => ok(file),
          }),
        },
      ]);
      await flush();
      const detail = listener.mock.calls[0][0].detail;
      expect(detail.files).toEqual([file]);
      expect(detail.paths).toEqual(["hero/hero.def"]);
    });

    it("emits a picked folder's files with webkitRelativePath", () => {
      const zone = mountDropZone({ directory: "" });
      const listener = vi.fn();
      zone.addEventListener("wuik-files-selected", listener);
      const file = new File(["x"], "a.png");
      Object.defineProperty(file, "webkitRelativePath", { value: "d/a.png" });
      const input = pickerInput(zone);
      Object.defineProperty(input, "files", { value: [file] });
      input.dispatchEvent(new Event("change"));
      expect(listener.mock.calls[0][0].detail.paths).toEqual(["d/a.png"]);
    });

    it("shows a rejected state when the folder cannot be read (error path)", async () => {
      const zone = mountDropZone({ directory: "" });
      const listener = vi.fn();
      zone.addEventListener("wuik-files-selected", listener);
      dropEntries(zone, [
        {
          webkitGetAsEntry: () => ({
            isFile: true,
            isDirectory: false,
            fullPath: "/x",
            file: (_ok: unknown, fail: (e: Error) => void) =>
              fail(new Error("denied")),
          }),
        },
      ]);
      await flush();
      expect(listener).not.toHaveBeenCalled();
      expect(statusText(zone)).toContain("Could not read");
    });
  });
});

describe("wuik-file-drop-zone — visible action, open/focus/reset and error state", () => {
  function parts(zone: Element) {
    const root = zone.shadowRoot as ShadowRoot;
    return {
      zoneButton: root.querySelector('[role="button"]') as HTMLElement,
      input: root.querySelector('input[type="file"]') as HTMLInputElement,
      action: root.querySelector(".action") as HTMLElement,
      status: root.querySelector('[role="status"]') as HTMLElement,
    };
  }

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("shows a visible choose-files action that the keyboard and screen readers reach through the zone only", () => {
    const { action, zoneButton } = parts(mountDropZone());
    expect(action.textContent).toBe("Choose files");
    expect(action.getAttribute("aria-hidden")).toBe("true");
    expect(zoneButton.querySelectorAll("button, [tabindex]")).toHaveLength(0);
  });

  it("names the action after a folder in directory mode", () => {
    const { action } = parts(mountDropZone({ directory: "" }));
    expect(action.textContent).toBe("Choose a folder");
  });

  it("opens the file picker from open()", () => {
    const zone = mountDropZone() as HTMLElement & { open(): void };
    const { input } = parts(zone);
    const clickSpy = vi.spyOn(input, "click");
    zone.open();
    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("does not open the file picker from open() while disabled (error path)", () => {
    const zone = mountDropZone({ disabled: "" }) as HTMLElement & {
      open(): void;
    };
    const { input } = parts(zone);
    const clickSpy = vi.spyOn(input, "click");
    zone.open();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it("moves keyboard focus to the zone from focus()", () => {
    const zone = mountDropZone();
    const { zoneButton } = parts(zone);
    zone.focus();
    expect(zone.shadowRoot?.activeElement).toBe(zoneButton);
  });

  it("forgets the selection, the status and the error from reset(), so the same file can be chosen again", () => {
    const zone = mountDropZone({
      error: "Could not load kfm.sff",
    }) as HTMLElement & {
      reset(): void;
    };
    const { zoneButton, status, input } = parts(zone);
    dispatchDrop(zone, [makeFile("kfm.sff", "application/octet-stream")]);
    const valueSetter = vi.fn();
    Object.defineProperty(input, "value", { set: valueSetter, get: () => "" });

    zone.reset();

    expect(status.textContent).toBe("");
    expect(zoneButton.classList.contains("is-accepted")).toBe(false);
    expect(zoneButton.classList.contains("is-error")).toBe(false);
    expect(zone.hasAttribute("error")).toBe(false);
    expect(valueSetter).toHaveBeenCalledWith("");
  });

  it("clears a folder selection and a rejected state on reset() (edge case)", async () => {
    const zone = mountDropZone({ accept: ".png" }) as HTMLElement & {
      reset(): void;
    };
    const { zoneButton, status } = parts(zone);
    dispatchDrop(zone, [makeFile("b.pdf", "application/pdf")]);
    expect(zoneButton.classList.contains("is-rejected")).toBe(true);
    zone.reset();
    expect(zoneButton.classList.contains("is-rejected")).toBe(false);
    expect(status.textContent).toBe("");
  });

  it("shows the error message instead of the success status, with the error state, when error is set after a selection", () => {
    const zone = mountDropZone();
    const { zoneButton, status } = parts(zone);
    dispatchDrop(zone, [makeFile("kfm.sff", "application/octet-stream")]);
    expect(status.textContent).toBe("Selected: kfm.sff");

    zone.setAttribute("error", "kfm.def could not be loaded: no sprite file");

    expect(status.textContent).toBe(
      "kfm.def could not be loaded: no sprite file",
    );
    expect(zoneButton.classList.contains("is-error")).toBe(true);
    expect(zoneButton.getAttribute("aria-invalid")).toBe("true");
  });

  it("returns to the selection status when the error attribute is removed", () => {
    const zone = mountDropZone();
    const { zoneButton, status } = parts(zone);
    dispatchDrop(zone, [makeFile("kfm.sff", "application/octet-stream")]);
    zone.setAttribute("error", "Load failed");
    zone.removeAttribute("error");
    expect(status.textContent).toBe("Selected: kfm.sff");
    expect(zoneButton.classList.contains("is-error")).toBe(false);
    expect(zoneButton.hasAttribute("aria-invalid")).toBe(false);
  });

  it("treats an empty error attribute as no error (edge case)", () => {
    const zone = mountDropZone({ error: "" });
    expect(parts(zone).zoneButton.classList.contains("is-error")).toBe(false);
  });

  it("paints the error state after the accepted state so a failed load is never green", () => {
    const style = hostStyleText(mountDropZone());
    expect(style.indexOf(".zone.is-error")).toBeGreaterThan(
      style.indexOf(".zone.is-accepted"),
    );
    expect(style).toContain("--wuik-color-error");
  });
});
