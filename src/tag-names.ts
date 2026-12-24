/**
 * The kit's elements in `HTMLElementTagNameMap`, so that
 * `document.createElement("wuik-button")` and `querySelector("wuik-tabs")`
 * are typed with the element's class. Types only: nothing here runs.
 * `src/tag-names.test.ts` keeps the list in step with the elements the
 * package defines.
 */
import type { WuikViewportElement } from "./canvas/viewport.ts";
import type { WuikViewport3DElement } from "./canvas3d/viewport-3d.ts";
import type { WuikAppShellElement } from "./components/app-shell.ts";
import type { WuikBadgeElement } from "./components/badge.ts";
import type { WuikButtonElement } from "./components/button.ts";
import type { WuikCheckboxElement } from "./components/checkbox.ts";
import type { WuikCodeFieldElement } from "./components/code-field.ts";
import type { WuikColorPickerElement } from "./components/color-picker.ts";
import type { WuikDialogElement } from "./components/dialog.ts";
import type { WuikEmptyStateElement } from "./components/empty-state.ts";
import type { WuikFieldPairElement } from "./components/field-pair.ts";
import type { WuikFileButtonElement } from "./components/file-button.ts";
import type { WuikFileDropZoneElement } from "./components/file-drop-zone.ts";
import type { WuikHelpHintElement } from "./components/help-hint.ts";
import type { WuikListRowElement } from "./components/list-row.ts";
import type { WuikPanelElement } from "./components/panel.ts";
import type { WuikProgressElement } from "./components/progress.ts";
import type {
  WuikRadioGroupElement,
  WuikRadioOptionElement,
} from "./components/radio-group.ts";
import type { WuikSectionHeaderElement } from "./components/section-header.ts";
import type { WuikSelectElement } from "./components/select.ts";
import type {
  WuikNavGroupElement,
  WuikNavItemElement,
  WuikSidebarNavElement,
} from "./components/sidebar-nav.ts";
import type { WuikSliderElement } from "./components/slider.ts";
import type { WuikSpinnerElement } from "./components/spinner.ts";
import type { WuikSwitchElement } from "./components/switch.ts";
import type {
  WuikTabPanelElement,
  WuikTabsElement,
} from "./components/tabs.ts";
import type { WuikTagElement } from "./components/tag.ts";
import type { WuikTextInputElement } from "./components/text-input.ts";
import type {
  WuikToastElement,
  WuikToastRegionElement,
} from "./components/toast.ts";
import type { WuikToolbarElement } from "./components/toolbar.ts";
import type { WuikTooltipElement } from "./components/tooltip.ts";
import type { WuikLocaleSwitcherElement } from "./i18n/locale-switcher.ts";
import type { WuikShortcutsPanelElement } from "./shortcuts/shortcut-panel.ts";
import type { WuikThemeSwitchElement } from "./theme/theme-switch.ts";

declare global {
  interface HTMLElementTagNameMap {
    "wuik-app-shell": WuikAppShellElement;
    "wuik-badge": WuikBadgeElement;
    "wuik-button": WuikButtonElement;
    "wuik-checkbox": WuikCheckboxElement;
    "wuik-code-field": WuikCodeFieldElement;
    "wuik-color-picker": WuikColorPickerElement;
    "wuik-field-pair": WuikFieldPairElement;
    "wuik-dialog": WuikDialogElement;
    "wuik-empty-state": WuikEmptyStateElement;
    "wuik-file-button": WuikFileButtonElement;
    "wuik-file-drop-zone": WuikFileDropZoneElement;
    "wuik-help-hint": WuikHelpHintElement;
    "wuik-list-row": WuikListRowElement;
    "wuik-locale-switcher": WuikLocaleSwitcherElement;
    "wuik-nav-group": WuikNavGroupElement;
    "wuik-nav-item": WuikNavItemElement;
    "wuik-panel": WuikPanelElement;
    "wuik-progress": WuikProgressElement;
    "wuik-radio-group": WuikRadioGroupElement;
    "wuik-radio-option": WuikRadioOptionElement;
    "wuik-section-header": WuikSectionHeaderElement;
    "wuik-select": WuikSelectElement;
    "wuik-shortcuts-panel": WuikShortcutsPanelElement;
    "wuik-sidebar-nav": WuikSidebarNavElement;
    "wuik-slider": WuikSliderElement;
    "wuik-spinner": WuikSpinnerElement;
    "wuik-switch": WuikSwitchElement;
    "wuik-tab-panel": WuikTabPanelElement;
    "wuik-tabs": WuikTabsElement;
    "wuik-tag": WuikTagElement;
    "wuik-text-input": WuikTextInputElement;
    "wuik-theme-switch": WuikThemeSwitchElement;
    "wuik-toast": WuikToastElement;
    "wuik-toast-region": WuikToastRegionElement;
    "wuik-toolbar": WuikToolbarElement;
    "wuik-tooltip": WuikTooltipElement;
    "wuik-viewport": WuikViewportElement;
    "wuik-viewport-3d": WuikViewport3DElement;
  }
}
