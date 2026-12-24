import { describe, expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };
import { version } from "../version.ts";

describe("package.json publish metadata", () => {
  it("declares public access for the scoped package", () => {
    expect(packageJson.publishConfig?.access).toBe("public");
  });

  it("keeps the published package name under the openkakutou scope", () => {
    expect(packageJson.name).toBe("@openkakutou/web-ui-kit");
  });

  it("stays in sync with the src/version.ts version constant", () => {
    expect(packageJson.version).toBe(version);
  });

  it("points every entry of exports, and the types field, at declarations that the build emits", () => {
    const exportsMap = packageJson.exports as Record<
      string,
      string | { types: string; default: string }
    >;
    expect(packageJson.types).toBe("./dist/types/src/index.d.ts");
    expect(exportsMap["."]).toEqual({
      types: "./dist/types/src/index.d.ts",
      default: "./dist/web-ui-kit.js",
    });
    expect(exportsMap["./testing/visual-preset"]).toEqual({
      types: "./dist/types/src/testing/visual-preset.d.ts",
      default: "./dist/visual-preset.js",
    });
    expect(exportsMap["./tokens.css"]).toBe("./dist/web-ui-kit.css");
  });

  it("builds the declarations after the bundle, which empties dist first", () => {
    const build = packageJson.scripts.build;
    expect(build.indexOf("vite build")).toBeGreaterThan(-1);
    expect(build.indexOf("tsconfig.build.json")).toBeGreaterThan(
      build.indexOf("vite build"),
    );
  });
});
