import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import "./index.ts";
import type { WuikButtonElement, WuikTabsElement } from "./index.ts";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    if (path.endsWith(".ts") && !path.endsWith(".test.ts")) {
      return [path];
    }
    return [];
  });
}

/** Every tag a module of the package registers, found in the sources. */
function registeredTags(): string[] {
  const tags = new Set<string>();
  for (const file of sourceFiles("src")) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(
      /customElements\.define\(\s*"(wuik-[a-z0-9-]+)"/g,
    )) {
      tags.add(match[1] as string);
    }
  }
  return [...tags].sort();
}

function mappedTags(): string[] {
  const text = readFileSync("src/tag-names.ts", "utf8");
  return [...text.matchAll(/^\s+"(wuik-[a-z0-9-]+)":/gm)]
    .map((match) => match[1] as string)
    .sort();
}

describe("HTMLElementTagNameMap of the kit's elements", () => {
  it("lists every element the package defines, no more and no fewer", () => {
    expect(mappedTags()).toEqual(registeredTags());
  });

  it("names only tags that are really registered once the package is imported", () => {
    for (const tag of mappedTags()) {
      expect(customElements.get(tag), tag).toBeDefined();
    }
  });

  it("types createElement and querySelector with the element's class (checked by tsc)", () => {
    // Without the map these lines are errors: an HTMLElement is not a WuikButtonElement.
    const button: WuikButtonElement = document.createElement("wuik-button");
    const tabs: WuikTabsElement | null = document.querySelector("wuik-tabs");
    expect(button.tagName).toBe("WUIK-BUTTON");
    expect(tabs).toBeNull();
  });
});
