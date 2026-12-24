import { describe, expect, it } from "vitest";
import { validatePackFileList } from "./validate-pack-file-list.ts";

const EXACT_EXPECTED_FILES = [
  "LICENSE",
  "README.md",
  "dist/visual-preset.js",
  "dist/web-ui-kit.css",
  "dist/web-ui-kit.js",
  "dist/types/src/index.d.ts",
  "dist/types/src/testing/visual-preset.d.ts",
  "package.json",
];

describe("validatePackFileList", () => {
  it("accepts the exact expected published file list", () => {
    expect(validatePackFileList(EXACT_EXPECTED_FILES)).toBeNull();
  });

  it("rejects a file list containing an unexpected extra file", () => {
    const result = validatePackFileList([
      ...EXACT_EXPECTED_FILES,
      "src/index.ts",
    ]);
    expect(result).not.toBeNull();
    expect(result).toContain("src/index.ts");
  });

  it("rejects a file list missing an expected file", () => {
    const withoutPackageJson = EXACT_EXPECTED_FILES.filter(
      (f) => f !== "package.json",
    );
    const result = validatePackFileList(withoutPackageJson);
    expect(result).not.toBeNull();
    expect(result).toContain("package.json");
  });

  it("rejects an empty file list", () => {
    const result = validatePackFileList([]);
    expect(result).not.toBeNull();
    expect(result).toContain("LICENSE");
    expect(result).toContain("README.md");
    expect(result).toContain("dist/visual-preset.js");
    expect(result).toContain("dist/web-ui-kit.css");
    expect(result).toContain("dist/web-ui-kit.js");
    expect(result).toContain("package.json");
  });

  it("accepts more declaration files under dist/types/src, one for each module of the package", () => {
    expect(
      validatePackFileList([
        ...EXACT_EXPECTED_FILES,
        "dist/types/src/components/button.d.ts",
        "dist/types/src/components/list-navigation.d.ts",
      ]),
    ).toBeNull();
  });

  it("rejects a declaration file outside dist/types/src", () => {
    const result = validatePackFileList([
      ...EXACT_EXPECTED_FILES,
      "src/index.d.ts",
    ]);
    expect(result).toContain("src/index.d.ts");
  });

  it("rejects a test, a source file or a map under dist/types/src", () => {
    for (const leaked of [
      "dist/types/src/components/button.test.d.ts",
      "dist/types/src/components/button.ts",
      "dist/types/src/components/button.d.ts.map",
    ]) {
      const result = validatePackFileList([...EXACT_EXPECTED_FILES, leaked]);
      expect(result).toContain(leaked);
    }
  });

  it("rejects a package with no declaration of the entry point", () => {
    const result = validatePackFileList(
      EXACT_EXPECTED_FILES.filter((f) => f !== "dist/types/src/index.d.ts"),
    );
    expect(result).toContain("dist/types/src/index.d.ts");
  });

  it("rejects a package with no declaration of the visual preset", () => {
    const result = validatePackFileList(
      EXACT_EXPECTED_FILES.filter(
        (f) => f !== "dist/types/src/testing/visual-preset.d.ts",
      ),
    );
    expect(result).toContain("dist/types/src/testing/visual-preset.d.ts");
  });
});
