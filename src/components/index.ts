/**
 * Barrel: importing this module registers every component (each module
 * self-registers on import) and re-exports their classes.
 */
export { WuikAppShellElement } from "./app-shell.ts";
export { WuikBadgeElement } from "./badge.ts";
export { WuikButtonElement } from "./button.ts";
export { WuikCheckboxElement } from "./checkbox.ts";
export { WuikCodeFieldElement } from "./code-field.ts";
export type { CodeProblem, CodeToken } from "./code-field.ts";
export { WuikColorPickerElement } from "./color-picker.ts";
export { WuikDialogElement } from "./dialog.ts";
export { WuikEmptyStateElement } from "./empty-state.ts";
export { WuikFieldPairElement } from "./field-pair.ts";
export { WuikFileButtonElement } from "./file-button.ts";
export { WuikFileDropZoneElement } from "./file-drop-zone.ts";
export { WuikHelpHintElement } from "./help-hint.ts";
export { attachListNavigation } from "./list-navigation.ts";
export type { ListNavigationOptions } from "./list-navigation.ts";
export { WuikListRowElement } from "./list-row.ts";
export { WuikPanelElement } from "./panel.ts";
export { WuikProgressElement } from "./progress.ts";
export {
  WuikRadioGroupElement,
  WuikRadioOptionElement,
} from "./radio-group.ts";
export { WuikSectionHeaderElement } from "./section-header.ts";
export { WuikSelectElement } from "./select.ts";
export {
  WuikNavGroupElement,
  WuikNavItemElement,
  WuikSidebarNavElement,
} from "./sidebar-nav.ts";
export { WuikSliderElement } from "./slider.ts";
export { WuikSpinnerElement } from "./spinner.ts";
export { WuikSwitchElement } from "./switch.ts";
export { WuikTabPanelElement, WuikTabsElement } from "./tabs.ts";
export type { TabChangeDetail } from "./tabs.ts";
export { WuikTagElement } from "./tag.ts";
export { WuikTextInputElement } from "./text-input.ts";
export { WuikToastElement, WuikToastRegionElement } from "./toast.ts";
export type { ToastOptions } from "./toast.ts";
export { WuikToolbarElement } from "./toolbar.ts";
export { WuikTooltipElement } from "./tooltip.ts";
