/**
 * Builds the shadow root of a component from its template. The template's
 * `<style>` is made into one constructed stylesheet, shared by every instance
 * (`adoptedStyleSheets`), instead of a `<style>` element that each instance
 * has parsed again: a list of three hundred rows parsed the same CSS three
 * hundred times. Where constructed stylesheets do not exist (jsdom), the
 * `<style>` stays in the template and each instance keeps its own.
 */

const sheets = new WeakMap<HTMLTemplateElement, CSSStyleSheet | null>();

function canAdopt(): boolean {
  return (
    typeof CSSStyleSheet === "function" &&
    "adoptedStyleSheets" in Document.prototype &&
    "replaceSync" in CSSStyleSheet.prototype
  );
}

/** The template's styles as one stylesheet (the `<style>` elements are taken out of the template), or `null` when this browser cannot share it. */
function sheetOf(template: HTMLTemplateElement): CSSStyleSheet | null {
  const known = sheets.get(template);
  if (known !== undefined) {
    return known;
  }
  let sheet: CSSStyleSheet | null = null;
  const styles = [...template.content.querySelectorAll("style")];
  if (styles.length > 0 && canAdopt()) {
    try {
      const made = new CSSStyleSheet();
      made.replaceSync(styles.map((style) => style.textContent).join("\n"));
      for (const style of styles) {
        style.remove();
      }
      sheet = made;
    } catch {
      sheet = null;
    }
  }
  sheets.set(template, sheet);
  return sheet;
}

export function attachTemplate(
  host: HTMLElement,
  template: HTMLTemplateElement,
  init: Omit<ShadowRootInit, "mode"> = {},
): ShadowRoot {
  const shadow = host.attachShadow({ mode: "open", ...init });
  const sheet = sheetOf(template);
  if (sheet !== null) {
    shadow.adoptedStyleSheets = [sheet];
  }
  shadow.appendChild(template.content.cloneNode(true));
  return shadow;
}
