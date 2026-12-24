/**
 * The page's theme: the remembered choice, else the system's, switched by
 * the app and remembered for the next visit. The kit's tokens follow no
 * system theme by themselves, only the `data-theme` attribute of the root
 * element (`.vibe/decisions/001-design-token-theme-switch-mechanism.md`):
 * this controller is what sets it.
 *
 * A controller holds no state of its own: the theme is the root element's
 * `data-theme` (dark unless it says `light`, the way the tokens read it), the
 * choice is in `localStorage` under the key the app gives (the values
 * `"light"` and `"dark"`), and a change is told to every controller of the
 * page through one document event, so every switch stays in step.
 */

export type Theme = "dark" | "light";

const CHANGE_EVENT = "wuik-theme-change";

export interface ThemeController {
  /** Sets `data-theme` to the starting theme without remembering it. Call it first in the app's entry module, before anything is drawn. */
  start(): void;
  /** The page's theme now. */
  current(): Theme;
  /** Sets the theme, remembers it and tells every controller of the page. */
  set(theme: Theme): void;
  /** Switches between dark and light. */
  toggle(): void;
  /** Calls `listener` with the new theme after each `set` or `toggle` on the page; returns the way to stop. */
  onChange(listener: (theme: Theme) => void): () => void;
}

/**
 * `storageKey` is the app's own key, so two apps on one origin never share a
 * choice. Without it the choice is not remembered.
 */
export function createThemeController(storageKey?: string): ThemeController {
  function readChoice(): string | null {
    if (storageKey === undefined) {
      return null;
    }
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  function writeChoice(theme: Theme): void {
    if (storageKey === undefined) {
      return;
    }
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch {
      // Storage blocked: the choice simply is not remembered.
    }
  }

  function startingTheme(): Theme {
    const choice = readChoice();
    if (choice === "light" || choice === "dark") {
      return choice;
    }
    const systemIsLight = window.matchMedia?.(
      "(prefers-color-scheme: light)",
    ).matches;
    return systemIsLight ? "light" : "dark";
  }

  function current(): Theme {
    const attribute = document.documentElement.getAttribute("data-theme");
    return attribute === "light" ? "light" : "dark";
  }

  function set(theme: Theme): void {
    document.documentElement.setAttribute("data-theme", theme);
    writeChoice(theme);
    document.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: theme }));
  }

  return {
    start() {
      document.documentElement.setAttribute("data-theme", startingTheme());
    },
    current,
    set,
    toggle() {
      let next: Theme = "dark";
      if (current() === "dark") {
        next = "light";
      }
      set(next);
    },
    onChange(listener) {
      const handle = (event: Event): void => {
        listener((event as CustomEvent<Theme>).detail);
      };
      document.addEventListener(CHANGE_EVENT, handle);
      return () => document.removeEventListener(CHANGE_EVENT, handle);
    },
  };
}
