import { afterEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./file-button.ts";

type FileButton = HTMLElement & { open(): void };

function mountFileButton(
  attributes: Record<string, string> = {},
  label = "Add files",
): FileButton {
  const element = document.createElement("wuik-file-button") as FileButton;
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  element.textContent = label;
  document.body.appendChild(element);
  return element;
}

function parts(element: Element) {
  const root = element.shadowRoot as ShadowRoot;
  return {
    button: root.querySelector("wuik-button") as HTMLElement,
    input: root.querySelector('input[type="file"]') as HTMLInputElement,
  };
}

function choose(input: HTMLInputElement, files: File[]): void {
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change"));
}

describe("wuik-file-button", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("renders its slotted label inside a real button", () => {
    const { button } = parts(mountFileButton());
    expect(button.querySelector("slot")).not.toBeNull();
  });

  it("does not flag its inner button as unlabelled when a label is slotted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { button } = parts(mountFileButton());
    const inner = button.shadowRoot?.querySelector("button") as HTMLElement;
    expect(inner.classList.contains("is-empty")).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it("opens the file picker when the button is clicked", () => {
    const element = mountFileButton();
    const { button, input } = parts(element);
    const clickSpy = vi.spyOn(input, "click");
    button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("opens the file picker from open()", () => {
    const element = mountFileButton();
    const clickSpy = vi.spyOn(parts(element).input, "click");
    element.open();
    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("does nothing on open() while disabled and disables the inner button (error path)", () => {
    const element = mountFileButton({ disabled: "" });
    const { button, input } = parts(element);
    const clickSpy = vi.spyOn(input, "click");
    element.open();
    expect(clickSpy).not.toHaveBeenCalled();
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(input.disabled).toBe(true);
  });

  it("follows disabled being removed later (edge case)", () => {
    const element = mountFileButton({ disabled: "" });
    element.removeAttribute("disabled");
    const { button, input } = parts(element);
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(input.disabled).toBe(false);
  });

  it("forwards accept and multiple to the native picker", () => {
    const { input } = parts(
      mountFileButton({ accept: ".png,image/jpeg", multiple: "" }),
    );
    expect(input.getAttribute("accept")).toBe(".png,image/jpeg");
    expect(input.multiple).toBe(true);
  });

  it("leaves a single-file picker without accept when neither attribute is set", () => {
    const { input } = parts(mountFileButton());
    expect(input.hasAttribute("accept")).toBe(false);
    expect(input.multiple).toBe(false);
  });

  it("styles the inner button as secondary unless a variant is given", () => {
    expect(parts(mountFileButton()).button.getAttribute("variant")).toBe(
      "secondary",
    );
    expect(
      parts(mountFileButton({ variant: "primary" })).button.getAttribute(
        "variant",
      ),
    ).toBe("primary");
  });

  it("emits wuik-files-selected with the chosen files", () => {
    const element = mountFileButton({ multiple: "" });
    const listener = vi.fn();
    element.addEventListener("wuik-files-selected", listener);
    const first = new File(["a"], "a.png", { type: "image/png" });
    const second = new File(["b"], "b.png", { type: "image/png" });

    choose(parts(element).input, [first, second]);

    expect(listener).toHaveBeenCalledOnce();
    expect(listener.mock.calls[0][0].detail.files).toEqual([first, second]);
    expect(listener.mock.calls[0][0].detail.rejected).toEqual([]);
  });

  it("keeps out of detail.files a file the accept list refuses, and reports it in detail.rejected", () => {
    const element = mountFileButton({ accept: ".png", multiple: "" });
    const listener = vi.fn();
    element.addEventListener("wuik-files-selected", listener);
    const png = new File(["a"], "a.png", { type: "image/png" });
    const pdf = new File(["b"], "b.pdf", { type: "application/pdf" });

    choose(parts(element).input, [png, pdf]);

    expect(listener.mock.calls[0][0].detail.files).toEqual([png]);
    expect(listener.mock.calls[0][0].detail.rejected).toEqual([pdf]);
  });

  it("still tells the app when every chosen file is refused, with an empty files list", () => {
    const element = mountFileButton({ accept: ".png" });
    const listener = vi.fn();
    element.addEventListener("wuik-files-selected", listener);
    const pdf = new File(["b"], "b.pdf");
    choose(parts(element).input, [pdf]);
    expect(listener.mock.calls[0][0].detail.files).toEqual([]);
    expect(listener.mock.calls[0][0].detail.rejected).toEqual([pdf]);
  });

  it("keeps only the first file when multiple is not set (edge case)", () => {
    const element = mountFileButton();
    const listener = vi.fn();
    element.addEventListener("wuik-files-selected", listener);
    const first = new File(["a"], "a.png");
    choose(parts(element).input, [first, new File(["b"], "b.png")]);
    expect(listener.mock.calls[0][0].detail.files).toEqual([first]);
  });

  it("does nothing when the picker is cancelled with no file (error path)", () => {
    const element = mountFileButton();
    const listener = vi.fn();
    element.addEventListener("wuik-files-selected", listener);
    choose(parts(element).input, []);
    expect(listener).not.toHaveBeenCalled();
  });

  it("clears the native input after a choice so the same file can be chosen again", () => {
    const element = mountFileButton();
    const { input } = parts(element);
    const valueSetter = vi.fn();
    Object.defineProperty(input, "value", { set: valueSetter, get: () => "" });
    choose(input, [new File(["a"], "a.png")]);
    expect(valueSetter).toHaveBeenCalledWith("");
  });

  it("styles itself with design tokens only", () => {
    const style =
      mountFileButton().shadowRoot?.querySelector("style")?.textContent ?? "";
    expect(style).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("is not shown while hidden", () => {
    const style =
      mountFileButton().shadowRoot?.querySelector("style")?.textContent ?? "";
    expect(style).toContain(":host([hidden])");
  });
});
