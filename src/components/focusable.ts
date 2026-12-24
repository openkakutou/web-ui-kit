/**
 * The elements that Tab reaches, in reading order, for a component that traps
 * or moves the focus (`<wuik-dialog>`).
 *
 * `querySelectorAll` cannot do it: it stops at a shadow root, so it never
 * finds the button of a `<wuik-button>` or the input of a `<wuik-text-input>`.
 * This walks the tree as the browser lays it out for Tab: the children of an
 * element, or the content of its (open) shadow root, where a `<slot>` stands
 * for the elements slotted into it (its fallback content when there are none).
 * A custom element's own shadow root is entered whatever the depth, so the
 * kit's components, an app's and the nested ones are all reached. A closed
 * shadow root cannot be entered.
 *
 * An element is left out, with what it holds, when it is `hidden`; a control
 * is left out when disabled (itself or through a disabled fieldset), when its
 * `tabindex` is negative (the rows of a roving list other than its tab stop),
 * and a link needs an `href`, an input is not `type="hidden"`. Only the
 * `hidden` attribute is looked at: a part hidden by a style rule is not known
 * here.
 */

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button",
  'input:not([type="hidden"])',
  "select",
  "textarea",
  "[tabindex]",
].join(", ");

function isFocusable(element: HTMLElement): boolean {
  if (!element.matches(FOCUSABLE_SELECTOR) || element.matches(":disabled")) {
    return false;
  }
  const tabindex = element.getAttribute("tabindex");
  return tabindex === null || Number(tabindex) >= 0;
}

function childrenOf(element: Element): Element[] {
  if (element.shadowRoot !== null) {
    return [...element.shadowRoot.children];
  }
  if (element instanceof HTMLSlotElement) {
    const assigned = element.assignedElements();
    if (assigned.length > 0) {
      return assigned;
    }
  }
  return [...element.children];
}

function collect(element: Element, found: HTMLElement[]): void {
  if (!(element instanceof HTMLElement) || element.hidden) {
    return;
  }
  if (isFocusable(element)) {
    found.push(element);
  }
  for (const child of childrenOf(element)) {
    collect(child, found);
  }
}

/** What Tab reaches inside `element`, starting with `element` itself when it takes the focus. */
export function focusableElementsOf(element: Element): HTMLElement[] {
  const found: HTMLElement[] = [];
  collect(element, found);
  return found;
}

/** What Tab reaches among the children of `root` (its light DOM, as a dialog's content), not looking at `root`'s own shadow root. */
export function focusableElementsIn(root: Element): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const child of root.children) {
    collect(child, found);
  }
  return found;
}
