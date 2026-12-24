import { afterEach, describe, expect, it } from "vitest";
import "./button.ts";
import "./checkbox.ts";
import "./color-picker.ts";
import "./file-button.ts";
import "./list-row.ts";
import "./sidebar-nav.ts";
import "./tag.ts";
import "./select.ts";
import "./slider.ts";
import "./switch.ts";
import "./text-input.ts";

/** Each control of the kit with the native control `focus()` on its host has to reach. */
const CASES: [string, string, string][] = [
  [
    "wuik-text-input",
    "<wuik-text-input label='Name'></wuik-text-input>",
    "input",
  ],
  [
    "wuik-select",
    "<wuik-select label='L'><option value='a'>A</option></wuik-select>",
    "select",
  ],
  ["wuik-slider", "<wuik-slider label='S'></wuik-slider>", "input"],
  [
    "wuik-color-picker",
    "<wuik-color-picker label='C'></wuik-color-picker>",
    "input",
  ],
  ["wuik-checkbox", "<wuik-checkbox label='C'></wuik-checkbox>", "input"],
  ["wuik-switch", "<wuik-switch label='S'></wuik-switch>", "input"],
  ["wuik-button", "<wuik-button>Play</wuik-button>", "button"],
  ["wuik-list-row", "<wuik-list-row>Standing</wuik-list-row>", "button"],
  ["wuik-tag", "<wuik-tag interactive>kfm.air</wuik-tag>", "button"],
  [
    "wuik-nav-item",
    "<wuik-sidebar-nav label='S'><wuik-nav-item value='a'>A</wuik-nav-item></wuik-sidebar-nav>",
    "button",
  ],
];

describe("focus() on the host of a form control", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  for (const [tag, html, inner] of CASES) {
    it(`${tag} gives the focus to its native ${inner}`, () => {
      document.body.innerHTML = html;
      const host = document.querySelector(tag) as HTMLElement;
      host.focus();
      expect(document.activeElement).toBe(host);
      expect(host.shadowRoot?.activeElement).toBe(
        host.shadowRoot?.querySelector(inner),
      );
    });

    it(`${tag} accepts the options of the native focus() without throwing`, () => {
      document.body.innerHTML = html;
      const host = document.querySelector(tag) as HTMLElement;
      expect(() => host.focus({ preventScroll: true })).not.toThrow();
      expect(host.shadowRoot?.activeElement).not.toBeNull();
    });
  }

  it("wuik-file-button gives the focus to its button", () => {
    document.body.innerHTML = "<wuik-file-button>Add</wuik-file-button>";
    const host = document.querySelector("wuik-file-button") as HTMLElement;
    host.focus();
    const button = host.shadowRoot?.querySelector("wuik-button") as HTMLElement;
    expect(host.shadowRoot?.activeElement).toBe(button);
    expect(button.shadowRoot?.activeElement).toBe(
      button.shadowRoot?.querySelector("button"),
    );
  });

  it("a disabled control keeps the focus where it is", () => {
    document.body.innerHTML =
      "<button id='other'>x</button><wuik-text-input disabled></wuik-text-input>";
    (document.querySelector("#other") as HTMLElement).focus();
    (document.querySelector("wuik-text-input") as HTMLElement).focus();
    expect(document.activeElement?.id).toBe("other");
  });
});
