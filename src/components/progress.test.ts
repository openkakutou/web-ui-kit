import { afterEach, describe, expect, it, vi } from "vitest";
import "../tokens/index.css";
import "./progress.ts";

function mountProgress(attributes: Record<string, string> = {}): HTMLElement {
  const progress = document.createElement("wuik-progress");
  for (const [name, value] of Object.entries(attributes)) {
    progress.setAttribute(name, value);
  }
  document.body.appendChild(progress);
  return progress;
}

const bar = (host: Element) =>
  host.shadowRoot?.querySelector('[role="progressbar"]') as HTMLElement;
const fill = (host: Element) =>
  host.shadowRoot?.querySelector(".fill") as HTMLElement;
const css = (host: Element) =>
  host.shadowRoot?.querySelector("style")?.textContent ?? "";

describe("wuik-progress", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("is a progress bar named by label, with its value, minimum and maximum", () => {
    const host = mountProgress({
      label: "Loading files",
      value: "30",
      max: "120",
    });
    expect(bar(host).getAttribute("aria-label")).toBe("Loading files");
    expect(bar(host).getAttribute("aria-valuemin")).toBe("0");
    expect(bar(host).getAttribute("aria-valuemax")).toBe("120");
    expect(bar(host).getAttribute("aria-valuenow")).toBe("30");
  });

  it("fills the share of the maximum the value is, 100 by default", () => {
    expect(fill(mountProgress({ label: "x", value: "25" })).style.width).toBe(
      "25%",
    );
    expect(
      fill(mountProgress({ label: "x", value: "30", max: "120" })).style.width,
    ).toBe("25%");
  });

  it("says nothing of its value when none is given, and is marked as indeterminate", () => {
    const host = mountProgress({ label: "Saving" });
    expect(bar(host).hasAttribute("aria-valuenow")).toBe(false);
    expect(bar(host).classList.contains("is-indeterminate")).toBe(true);
    expect(fill(host).style.width).toBe("");
  });

  it("is indeterminate for a value that is not a number, as a number it does not have to show", () => {
    for (const bad of ["", "abc", "NaN", "Infinity"]) {
      const host = mountProgress({ label: "x", value: bad });
      expect(bar(host).hasAttribute("aria-valuenow")).toBe(false);
      expect(bar(host).classList.contains("is-indeterminate")).toBe(true);
    }
  });

  it("clamps a value below 0 or above the maximum", () => {
    const low = mountProgress({ label: "x", value: "-5" });
    expect(bar(low).getAttribute("aria-valuenow")).toBe("0");
    expect(fill(low).style.width).toBe("0%");
    const high = mountProgress({ label: "x", value: "130", max: "100" });
    expect(bar(high).getAttribute("aria-valuenow")).toBe("100");
    expect(fill(high).style.width).toBe("100%");
  });

  it("goes back to 100 for a maximum that is not a positive number", () => {
    for (const bad of ["0", "-3", "abc", ""]) {
      const host = mountProgress({ label: "x", value: "50", max: bad });
      expect(bar(host).getAttribute("aria-valuemax")).toBe("100");
    }
  });

  it("follows its attributes as they change, and from a value to none", () => {
    const host = mountProgress({ label: "x", value: "10" });
    host.setAttribute("value", "60");
    expect(bar(host).getAttribute("aria-valuenow")).toBe("60");
    expect(fill(host).style.width).toBe("60%");
    host.removeAttribute("value");
    expect(bar(host).hasAttribute("aria-valuenow")).toBe(false);
    expect(fill(host).style.width).toBe("");
  });

  it("gives the text a screen reader reads with value-text, as aria-valuetext", () => {
    const host = mountProgress({
      label: "Loading",
      value: "3",
      max: "12",
      "value-text": "3 of 12 files",
    });
    expect(bar(host).getAttribute("aria-valuetext")).toBe("3 of 12 files");
    host.removeAttribute("value-text");
    expect(bar(host).hasAttribute("aria-valuetext")).toBe(false);
  });

  it("warns, and fabricates no name, when it has no label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const host = mountProgress({ value: "10" });
    expect(warn).toHaveBeenCalledOnce();
    expect(bar(host).hasAttribute("aria-label")).toBe(false);
  });

  it("does not warn when it has a label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mountProgress({ label: "Loading", value: "10" });
    expect(warn).not.toHaveBeenCalled();
  });

  it("uses tokens only, a 3:1 edge on the track, and slows the indeterminate motion for reduced motion", () => {
    const style = css(mountProgress({ label: "x" }));
    expect(style).toContain("var(--wuik-color-primary)");
    expect(style).toContain("var(--wuik-color-border-control)");
    expect(style).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(style).toMatch(
      /prefers-reduced-motion: reduce\)\s*{[^}]*{[^}]*animation-duration:\s*3s/,
    );
  });

  it("hides with the hidden attribute", () => {
    expect(css(mountProgress({ label: "x" }))).toMatch(
      /:host\(\[hidden\]\)\s*{[^}]*display:\s*none/,
    );
  });
});
