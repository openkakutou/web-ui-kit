import "../src/tokens/index.css";
import "../src/components/panel.ts";
import "../src/components/toolbar.ts";
import "../src/components/tabs.ts";
import "../src/components/text-input.ts";
import "../src/components/app-shell.ts";
import "../src/components/file-drop-zone.ts";
import "../src/components/file-button.ts";
import "../src/components/tag.ts";
import "../src/components/spinner.ts";
import "../src/components/radio-group.ts";
import "../src/components/slider.ts";
import "../src/components/color-picker.ts";
import "../src/components/button.ts";
import "../src/components/dialog.ts";
import "../src/canvas/viewport.ts";
import "../src/canvas3d/viewport-3d.ts";
import "../src/shortcuts/shortcut-panel.ts";
import "../src/i18n/locale-switcher.ts";
import "../src/components/badge.ts";
import "../src/components/tooltip.ts";
import "../src/components/help-hint.ts";
import "../src/components/list-row.ts";
import "../src/components/section-header.ts";
import "../src/components/select.ts";
import "../src/components/checkbox.ts";
import "../src/components/switch.ts";
import "../src/components/sidebar-nav.ts";
import "../src/components/toast.ts";
import "../src/theme/theme-switch.ts";
import "../src/components/progress.ts";
import "../src/components/empty-state.ts";
import "../src/components/code-field.ts";
import "../src/components/field-pair.ts";
import { attachListNavigation } from "../src/components/list-navigation.ts";
import { initI18n } from "../src/i18n/i18n.ts";
import { ShortcutManager } from "../src/shortcuts/shortcut-manager.ts";

document.querySelector("#theme-toggle").addEventListener("click", () => {
  const isLight =
    document.documentElement.getAttribute("data-theme") === "light";
  document.documentElement.setAttribute(
    "data-theme",
    isLight ? "dark" : "light",
  );
});

const app = document.querySelector("#app");

app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>App shells</h2>
  <div id="section-app-shells">
    <div style="height: 300px; border: 1px dashed gray;">
      <wuik-app-shell id="shell-full">
        <wuik-toolbar slot="toolbar">
          <button type="button">New</button>
          <button type="button">Save</button>
        </wuik-toolbar>
        <wuik-panel slot="sidebar">
          <span slot="header">Navigation</span>
          <p>Sidebar content</p>
        </wuik-panel>
        <wuik-tabs>
          <wuik-tab-panel label="Details">Main details content</wuik-tab-panel>
          <wuik-tab-panel label="History">Main history content</wuik-tab-panel>
        </wuik-tabs>
      </wuik-app-shell>
    </div>

    <div style="height: 150px; border: 1px dashed gray;">
      <wuik-app-shell id="shell-empty-slots">
        <p>Main content only, no toolbar or sidebar slotted.</p>
      </wuik-app-shell>
    </div>
  </div>

  <h2>Toolbar (narrow, many buttons — should scroll, not clip)</h2>
  <div id="section-toolbar" style="max-width: 300px;">
    <wuik-toolbar id="toolbar-narrow">
      <button type="button">New</button>
      <button type="button">Open</button>
      <button type="button">Save</button>
      <button type="button">Save As</button>
      <button type="button">Export</button>
      <button type="button">Print</button>
    </wuik-toolbar>
  </div>

  <h2>Tabs</h2>
  <div id="section-tabs">
    <wuik-tabs id="tabs-demo">
      <wuik-tab-panel label="Details">Details content</wuik-tab-panel>
      <wuik-tab-panel label="History">History content</wuik-tab-panel>
      <wuik-tab-panel label="Settings">Settings content</wuik-tab-panel>
    </wuik-tabs>
  </div>

  <h2>Panels</h2>
  <div id="section-panels">
    <wuik-panel id="panel-with-header">
      <span slot="header">Settings</span>
      <p>This panel has a header and some body text.</p>
    </wuik-panel>

    <wuik-panel id="panel-without-header">
      <p>This panel has no header slotted — there should be no empty header row or seam above this text.</p>
    </wuik-panel>
  </div>

  <h2>File drop-zones</h2>
  <div id="section-drop-zones">
    <wuik-file-drop-zone id="drop-zone-default" style="max-width: 400px;"></wuik-file-drop-zone>
    <p id="drop-zone-default-result"></p>

    <wuik-file-drop-zone id="drop-zone-images" accept=".png,.jpg" multiple style="max-width: 400px;">
      Drop image files here (PNG or JPG only)
    </wuik-file-drop-zone>
    <p id="drop-zone-images-result"></p>

    <wuik-file-drop-zone id="drop-zone-disabled" disabled style="max-width: 400px;"></wuik-file-drop-zone>
  </div>

  <h2>Radio groups</h2>
  <div id="section-radio-groups">
    <wuik-radio-group id="radio-group-default" label="Which file is the lifebar?" value="fight.def" style="max-width: 400px;">
      <wuik-radio-option value="fight.def">fight.def</wuik-radio-option>
      <wuik-radio-option value="fight2.def">fight2.def</wuik-radio-option>
      <wuik-radio-option value="fight3.def">fight3.def</wuik-radio-option>
    </wuik-radio-group>
    <p id="radio-group-default-result"></p>

    <wuik-radio-group id="radio-group-invalid" label="Duplicate values demo" style="max-width: 400px;">
      <wuik-radio-option value="a">Option A</wuik-radio-option>
      <wuik-radio-option value="a">Option A (duplicate)</wuik-radio-option>
    </wuik-radio-group>

    <wuik-radio-group id="radio-group-disabled" label="Disabled demo" value="b" disabled style="max-width: 400px;">
      <wuik-radio-option value="a">Option A</wuik-radio-option>
      <wuik-radio-option value="b">Option B</wuik-radio-option>
    </wuik-radio-group>
  </div>

  <h2>Sliders</h2>
  <div id="section-sliders">
    <wuik-slider id="slider-default" style="max-width: 400px;"></wuik-slider>
    <p id="slider-default-result"></p>

    <wuik-slider id="slider-custom" min="10" max="20" step="2" value="14" style="max-width: 400px;"></wuik-slider>
    <wuik-slider id="slider-invalid" min="10" max="5" style="max-width: 400px;"></wuik-slider>
    <wuik-slider id="slider-disabled" disabled value="30" style="max-width: 400px;"></wuik-slider>
  </div>

  <h2>Color pickers</h2>
  <div id="section-color-pickers">
    <wuik-color-picker id="color-picker-default" value="#2563eb" palette="#dc2626,#16a34a,#2563eb,#d97706"></wuik-color-picker>
    <p id="color-picker-result"></p>

    <wuik-color-picker id="color-picker-invalid" value="not-a-color"></wuik-color-picker>
    <wuik-color-picker id="color-picker-disabled" disabled value="#2563eb" palette="#dc2626"></wuik-color-picker>
  </div>

  <h2>Buttons (variants)</h2>
  <div id="section-buttons">
    <wuik-button id="button-primary" variant="primary">Primary</wuik-button>
    <wuik-button id="button-secondary" variant="secondary">Secondary</wuik-button>
    <wuik-button id="button-danger" variant="danger">Delete</wuik-button>
    <wuik-button id="button-disabled" disabled>Disabled</wuik-button>
    <wuik-button id="button-empty"></wuik-button>
    <wuik-button id="button-pressed-primary" pressed>Bold</wuik-button>
    <wuik-button id="button-pressed-secondary" variant="secondary" pressed>Italic</wuik-button>
    <wuik-button id="button-pressed-danger" variant="danger" pressed>Mute</wuik-button>
    <wuik-button id="button-pressed-disabled" pressed disabled>Bold</wuik-button>
    <p id="button-click-result"></p>
  </div>

  <h2>Dialogs</h2>
  <div id="section-dialogs">
    <button type="button" id="dialog-trigger-default">Open dialog</button>
    <wuik-dialog id="dialog-default">
      <span slot="heading">Preferences</span>
      <p>Some preferences content.</p>
      <label>Name <input id="dialog-default-input" /></label>
      <button type="button" id="dialog-default-save">Save</button>
    </wuik-dialog>

    <button type="button" id="dialog-trigger-no-heading">Open dialog without heading (should warn)</button>
    <wuik-dialog id="dialog-no-heading">
      <p>This dialog has no slotted heading — it should log a console warning and have no aria-labelledby.</p>
    </wuik-dialog>

    <button type="button" id="dialog-trigger-confirm">Open confirmation dialog (no other focusable content)</button>
    <wuik-dialog id="dialog-confirm">
      <span slot="heading">Delete item?</span>
      <p>This cannot be undone.</p>
    </wuik-dialog>
    <p id="dialog-result"></p>
  </div>

  <h2>Viewport (2D zoom/pan control)</h2>
  <div id="section-viewport" style="width: 300px; height: 200px; border: 1px dashed gray;">
    <wuik-viewport id="viewport-demo" label="Sprite preview" style="width: 100%; height: 100%;">
      <div style="width: 200px; height: 150px; background: linear-gradient(135deg, #2563eb, #16a34a);"></div>
    </wuik-viewport>
  </div>

  <h2>Viewport 3D (orbit/pan/zoom control)</h2>
  <div id="section-viewport-3d" style="width: 300px; height: 200px; border: 1px dashed gray;">
    <wuik-viewport-3d id="viewport-3d-demo" label="3D model preview" style="width: 100%; height: 100%;"></wuik-viewport-3d>
  </div>

  <h2>Shortcuts panel</h2>
  <div id="section-shortcuts">
    <wuik-shortcuts-panel id="shortcuts-demo"></wuik-shortcuts-panel>
  </div>

  <h2>Locale switcher</h2>
  <div id="section-locale">
    <wuik-locale-switcher id="locale-demo"></wuik-locale-switcher>
  </div>

  <h2>Tabs (vertical orientation, sidebar-style)</h2>
  <!--
    Appended as the very last section on the page, not next to the existing
    horizontal "Tabs" demo above: a Playwright element screenshot only
    depends on that element's own position/size, so nothing above this
    point in the page is affected. See
    .vibe/decisions/020-tabs-vertical-orientation-and-baseline-shift-avoidance.md.
  -->
  <div id="section-tabs-vertical" style="max-width: 200px;">
    <wuik-tabs id="tabs-vertical-demo" orientation="vertical">
      <wuik-tab-panel label="Details">Details content</wuik-tab-panel>
      <wuik-tab-panel label="History">History content</wuik-tab-panel>
      <wuik-tab-panel label="Long section name that wraps">Settings content</wuik-tab-panel>
    </wuik-tabs>
  </div>

  <h2>Text inputs</h2>
  <!--
    Appended as the very last section on the page, matching the existing
    "append, never insert above" convention for this fixture — see
    .vibe/decisions/020-tabs-vertical-orientation-and-baseline-shift-avoidance.md.
  -->
  <div id="section-text-inputs" style="max-width: 320px; display: flex; flex-direction: column; gap: 1rem;">
    <wuik-text-input id="text-input-default" label="Display name" placeholder="e.g. Ryu"></wuik-text-input>
    <p id="text-input-default-result"></p>

    <wuik-text-input id="text-input-required" label="Character name" required></wuik-text-input>
    <p>Blur the field above while empty to see the built-in required error.</p>

    <wuik-text-input id="text-input-invalid" label="Name" value="Ryu" error="Name already taken."></wuik-text-input>

    <wuik-text-input id="text-input-disabled" label="Locked field" value="Cannot edit" disabled></wuik-text-input>
  </div>
  `,
);

document.querySelector("#button-primary").addEventListener("click", () => {
  document.querySelector("#button-click-result").textContent =
    "Primary button clicked";
});

document
  .querySelector("#color-picker-default")
  .addEventListener("wuik-change", (event) => {
    document.querySelector("#color-picker-result").textContent =
      `Selected: ${event.detail.value}`;
  });

document
  .querySelector("#radio-group-default")
  .addEventListener("wuik-change", (event) => {
    document.querySelector("#radio-group-default-result").textContent =
      `Selected: ${event.detail.value}`;
  });

document
  .querySelector("#slider-default")
  .addEventListener("wuik-input", (event) => {
    document.querySelector("#slider-default-result").textContent =
      `Live value: ${event.detail.value}`;
  });

document
  .querySelector("#text-input-default")
  .addEventListener("wuik-input", (event) => {
    document.querySelector("#text-input-default-result").textContent =
      `Live value: ${event.detail.value}`;
  });

document
  .querySelector("#drop-zone-default")
  .addEventListener("wuik-files-selected", (event) => {
    document.querySelector("#drop-zone-default-result").textContent =
      `Selected: ${event.detail.files.map((file) => file.name).join(", ")}`;
  });

document
  .querySelector("#drop-zone-images")
  .addEventListener("wuik-files-selected", (event) => {
    document.querySelector("#drop-zone-images-result").textContent =
      `Selected: ${event.detail.files.map((file) => file.name).join(", ")}`;
  });

document
  .querySelector("#dialog-trigger-default")
  .addEventListener("click", () => {
    document.querySelector("#dialog-default").showModal();
  });
document
  .querySelector("#dialog-trigger-no-heading")
  .addEventListener("click", () => {
    document.querySelector("#dialog-no-heading").showModal();
  });
document
  .querySelector("#dialog-trigger-confirm")
  .addEventListener("click", () => {
    document.querySelector("#dialog-confirm").showModal();
  });
document.querySelector("#dialog-default-save").addEventListener("click", () => {
  document.querySelector("#dialog-default").close();
});
for (const id of ["dialog-default", "dialog-no-heading", "dialog-confirm"]) {
  document.querySelector(`#${id}`).addEventListener("wuik-close", (event) => {
    document.querySelector("#dialog-result").textContent =
      `${id} closed: ${event.detail.reason}`;
  });
}

const shortcutManager = new ShortcutManager({
  storageKey: "dev-preview-shortcuts",
});
shortcutManager.register({ id: "save", label: "Save", defaultKey: "Ctrl+S" });
shortcutManager.register({ id: "undo", label: "Undo", defaultKey: "Ctrl+Z" });
shortcutManager.register({ id: "redo", label: "Redo", defaultKey: "Ctrl+Y" });
document.querySelector("#shortcuts-demo").manager = shortcutManager;

initI18n({
  namespace: "devpreview",
  resources: {
    en: { devpreview: {} },
    fr: { devpreview: {} },
  },
}).then((instance) => {
  document.querySelector("#locale-demo").i18n = instance;
});

// Appended last, deliberately: newest sections never go above existing ones
// (see .vibe/decisions/020).
app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Navigation and section header</h2>
  <div id="section-navigation" style="display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap;">
    <wuik-sidebar-nav label="Sections" style="width: 240px;">
      <wuik-nav-group label="Character">
        <wuik-nav-item value="identity" shortcut="1">Identity</wuik-nav-item>
      </wuik-nav-group>
      <wuik-nav-group label="Logic">
        <wuik-nav-item value="states" shortcut="5" current>States</wuik-nav-item>
        <wuik-nav-item value="commands" shortcut="6" badge-error="2" badge-warning="1" badge-label="2 errors, 1 warning">Commands</wuik-nav-item>
      </wuik-nav-group>
    </wuik-sidebar-nav>
    <wuik-sidebar-nav label="Sections (collapsed)" collapsed style="width: 56px;">
      <wuik-nav-group label="Logic">
        <wuik-nav-item value="states" shortcut="5" current><span slot="icon" aria-hidden="true">◆</span>States</wuik-nav-item>
        <wuik-nav-item value="commands" shortcut="6" badge-error="2" badge-label="2 errors"><span slot="icon" aria-hidden="true">▣</span>Commands</wuik-nav-item>
      </wuik-nav-group>
    </wuik-sidebar-nav>
    <div style="flex: 1; min-width: 280px; display: flex; flex-direction: column; gap: 12px;">
      <wuik-section-header heading="States" description="What the character does at each moment.">
        <wuik-help-hint slot="help" label="Help: StateDef">A StateDef describes what the character does in one state.</wuik-help-hint>
        <wuik-button slot="actions" variant="secondary">Add a StateDef</wuik-button>
      </wuik-section-header>
      <div>
        <wuik-list-row expandable expanded><b>StateDef 0 — Standing</b><span slot="end">3 controllers</span></wuik-list-row>
        <wuik-list-row selected><b>StateDef 20 — Walking</b><span slot="end">2 controllers</span></wuik-list-row>
        <wuik-list-row expandable><b>StateDef 200 — Standing punch</b><span slot="end">5 controllers</span></wuik-list-row>
      </div>
    </div>
  </div>

  <h2>Feedback and form parts</h2>
  <div id="section-feedback" style="display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start; max-width: 720px;">
    <div style="display: flex; gap: 8px; align-items: center;">
      <wuik-badge variant="neutral" count="12" label="12 items"></wuik-badge>
      <wuik-badge variant="error" count="2" label="2 errors"></wuik-badge>
      <wuik-badge variant="warning" count="1" label="1 warning"></wuik-badge>
      <wuik-badge variant="success" count="3" label="3 valid"></wuik-badge>
    </div>
    <wuik-tooltip text="Undo (Ctrl+Z)"><wuik-button variant="ghost" aria-label="Undo">↶</wuik-button></wuik-tooltip>
    <wuik-select label="Language" value="fr" style="width: 200px;">
      <option value="en">English</option>
      <option value="fr">Français</option>
    </wuik-select>
    <div style="display: flex; flex-direction: column; gap: 8px; width: 100%;">
      <wuik-toast variant="success" duration="0">Exported 12 files.</wuik-toast>
      <wuik-toast variant="error" duration="0">Export failed: invalid key sequence in kfm.cmd.</wuik-toast>
    </div>
  </div>
`,
);

app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Toggles</h2>
  <div id="section-toggles" style="display: flex; gap: 32px; flex-wrap: wrap; align-items: flex-start; max-width: 720px;">
    <div style="display: flex; flex-direction: column; gap: 8px; width: 300px;">
      <wuik-checkbox label="Unchecked"></wuik-checkbox>
      <wuik-checkbox label="Checked" checked></wuik-checkbox>
      <wuik-checkbox label="Indeterminate" indeterminate></wuik-checkbox>
      <wuik-checkbox label="Disabled" disabled></wuik-checkbox>
      <wuik-checkbox label="Disabled checked" disabled checked></wuik-checkbox>
      <wuik-checkbox label="Invalid" error="This option is required."></wuik-checkbox>
      <wuik-checkbox label="Hidden label" hide-label checked></wuik-checkbox>
      <wuik-checkbox label="A very long label that must wrap onto several lines at a narrow width without breaking the control alignment"></wuik-checkbox>
    </div>
    <div style="display: flex; flex-direction: column; gap: 8px; width: 300px;">
      <wuik-switch label="Unchecked"></wuik-switch>
      <wuik-switch label="Checked" checked></wuik-switch>
      <wuik-switch label="Disabled" disabled></wuik-switch>
      <wuik-switch label="Disabled checked" disabled checked></wuik-switch>
      <wuik-switch label="Invalid" error="This option is required."></wuik-switch>
      <wuik-switch label="Hidden label" hide-label checked></wuik-switch>
      <wuik-switch label="A very long label that must wrap onto several lines at a narrow width without breaking the control alignment"></wuik-switch>
    </div>
  </div>
`,
);

app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Selects</h2>
  <div id="section-selects" style="display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start; max-width: 720px;">
    <wuik-select label="Language" value="fr" style="width: 200px;">
      <option value="en">English</option>
      <option value="fr">Français</option>
    </wuik-select>
    <wuik-select aria-label="Animation" style="width: 200px;">
      <option value="idle">Idle</option>
      <option value="walk">Walk</option>
    </wuik-select>
    <wuik-select label="Disabled" disabled style="width: 200px;">
      <option value="en">English</option>
    </wuik-select>
    <wuik-select label="Invalid" error="Choose a language." style="width: 200px;">
      <option value="">— none —</option>
      <option value="en">English</option>
    </wuik-select>
    <wuik-select label="Placeholder" style="width: 200px;">
      <option value="">— none —</option>
      <option value="en">English</option>
    </wuik-select>
    <wuik-select label="Grouped" style="width: 200px;">
      <optgroup label="Stances">
        <option value="stand">Stand</option>
        <option value="crouch">Crouch</option>
      </optgroup>
      <optgroup label="Attacks">
        <option value="punch">Punch</option>
      </optgroup>
    </wuik-select>
    <wuik-select label="Long list" style="width: 200px;">
      <option value="long">A very long option text that must stay within the width of its host without overflowing the layout</option>
      <option value="s1">Sprite 1</option><option value="s2">Sprite 2</option><option value="s3">Sprite 3</option><option value="s4">Sprite 4</option><option value="s5">Sprite 5</option><option value="s6">Sprite 6</option><option value="s7">Sprite 7</option><option value="s8">Sprite 8</option><option value="s9">Sprite 9</option><option value="s10">Sprite 10</option><option value="s11">Sprite 11</option><option value="s12">Sprite 12</option><option value="s13">Sprite 13</option><option value="s14">Sprite 14</option><option value="s15">Sprite 15</option><option value="s16">Sprite 16</option><option value="s17">Sprite 17</option><option value="s18">Sprite 18</option><option value="s19">Sprite 19</option><option value="s20">Sprite 20</option><option value="s21">Sprite 21</option><option value="s22">Sprite 22</option><option value="s23">Sprite 23</option><option value="s24">Sprite 24</option><option value="s25">Sprite 25</option><option value="s26">Sprite 26</option><option value="s27">Sprite 27</option><option value="s28">Sprite 28</option><option value="s29">Sprite 29</option><option value="s30">Sprite 30</option><option value="s31">Sprite 31</option><option value="s32">Sprite 32</option><option value="s33">Sprite 33</option><option value="s34">Sprite 34</option><option value="s35">Sprite 35</option><option value="s36">Sprite 36</option><option value="s37">Sprite 37</option><option value="s38">Sprite 38</option><option value="s39">Sprite 39</option><option value="s40">Sprite 40</option><option value="s41">Sprite 41</option><option value="s42">Sprite 42</option><option value="s43">Sprite 43</option><option value="s44">Sprite 44</option><option value="s45">Sprite 45</option><option value="s46">Sprite 46</option><option value="s47">Sprite 47</option><option value="s48">Sprite 48</option><option value="s49">Sprite 49</option><option value="s50">Sprite 50</option><option value="s51">Sprite 51</option><option value="s52">Sprite 52</option><option value="s53">Sprite 53</option><option value="s54">Sprite 54</option><option value="s55">Sprite 55</option><option value="s56">Sprite 56</option><option value="s57">Sprite 57</option><option value="s58">Sprite 58</option><option value="s59">Sprite 59</option>
    </wuik-select>
  </div>
`,
);

// Appended last, like every section above (see .vibe/decisions/020): the UX
// pass of backlog item 037, one section per fixed behaviour.
app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>File drop-zone: action and error state</h2>
  <div id="section-drop-zone-states" style="display: flex; flex-direction: column; gap: 16px; max-width: 400px;">
    <wuik-file-drop-zone id="drop-zone-action"></wuik-file-drop-zone>
    <wuik-file-drop-zone id="drop-zone-folder-action" directory></wuik-file-drop-zone>
    <!-- A file was accepted, then loading it failed: the error must win over the green state. -->
    <wuik-file-drop-zone id="drop-zone-error" error="kfm.def could not be loaded: no sprite file"></wuik-file-drop-zone>
  </div>

  <h2>File button</h2>
  <div id="section-file-button" style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; max-width: 420px;">
    <wuik-file-button id="file-button-default" accept=".png,.jpg">Add an image</wuik-file-button>
    <wuik-file-button id="file-button-multiple" variant="primary" multiple>Add files</wuik-file-button>
    <wuik-file-button id="file-button-disabled" disabled>Add files</wuik-file-button>
  </div>

  <h2>Help hint near the edge of the screen</h2>
  <div id="section-help-hint-edge" style="height: 150px; display: flex; justify-content: space-between; align-items: flex-start;">
    <wuik-help-hint id="hint-edge-left" label="Help: StateDef">A StateDef describes what the character does in one state. It stays inside the screen even this close to the left edge.</wuik-help-hint>
    <wuik-help-hint id="hint-edge-right" label="Help: Clsn">Clsn boxes are the hit and hurt rectangles of a sprite. It stays inside the screen even this close to the right edge.</wuik-help-hint>
  </div>

  <h2>Dialog heading</h2>
  <div id="section-dialog-heading">
    <wuik-dialog id="dialog-h3">
      <h3 slot="heading">Leave this character?</h3>
      <p>Your changes have not been exported.</p>
    </wuik-dialog>
  </div>

  <h2>Tabs that scroll</h2>
  <div id="section-tabs-overflow" style="display: flex; gap: 24px; align-items: flex-start; max-width: 540px;">
    <wuik-tabs id="tabs-overflow-horizontal" style="width: 320px;">
      <wuik-tab-panel label="Identity">Identity</wuik-tab-panel>
      <wuik-tab-panel label="Sprites">Sprites</wuik-tab-panel>
      <wuik-tab-panel label="Animations">Animations</wuik-tab-panel>
      <wuik-tab-panel label="States">States</wuik-tab-panel>
      <wuik-tab-panel label="Commands">Commands</wuik-tab-panel>
      <wuik-tab-panel label="Sounds">Sounds</wuik-tab-panel>
      <wuik-tab-panel label="Palettes">Palettes</wuik-tab-panel>
    </wuik-tabs>
    <wuik-tabs id="tabs-overflow-vertical" orientation="vertical" style="display: flex; flex-direction: column; height: 130px; width: 160px;">
      <wuik-tab-panel label="Identity">Identity</wuik-tab-panel>
      <wuik-tab-panel label="Sprites">Sprites</wuik-tab-panel>
      <wuik-tab-panel label="Animations">Animations</wuik-tab-panel>
      <wuik-tab-panel label="States">States</wuik-tab-panel>
      <wuik-tab-panel label="Commands">Commands</wuik-tab-panel>
      <wuik-tab-panel label="Sounds">Sounds</wuik-tab-panel>
    </wuik-tabs>
  </div>

  <h2>Tags</h2>
  <div id="section-tags" style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; max-width: 520px;">
    <wuik-tag>kfm.sff</wuik-tag>
    <wuik-tag>StateDef 200</wuik-tag>
    <wuik-tag disabled>kfm.snd</wuik-tag>
    <wuik-tag id="tag-clickable" interactive>kfm.air</wuik-tag>
    <wuik-tag interactive disabled>kfm.cmd</wuik-tag>
  </div>

  <h2>App shell with an empty sidebar and a long title</h2>
  <div id="section-app-shell-empty-sidebar" style="width: 390px; height: 150px; border: 1px dashed gray;">
    <wuik-app-shell id="shell-long-title">
      <wuik-toolbar slot="toolbar">
        <strong style="white-space: nowrap;">A very long character name that must never push the page sideways</strong>
      </wuik-toolbar>
      <p id="shell-long-title-main">Main content</p>
    </wuik-app-shell>
  </div>

  <h2>The hidden attribute</h2>
  <div id="section-hidden" style="display: flex; gap: 12px; align-items: center; max-width: 420px;">
    <wuik-button variant="secondary">Visible button</wuik-button>
    <wuik-button id="hidden-button" hidden>Hidden button</wuik-button>
    <wuik-spinner id="hidden-spinner" hidden label="Hidden spinner"></wuik-spinner>
    <wuik-file-button id="hidden-file-button" hidden>Hidden file button</wuik-file-button>
    <wuik-tag id="hidden-tag" hidden>hidden tag</wuik-tag>
    <wuik-spinner label="Visible spinner"></wuik-spinner>
  </div>
`,
);

// A file is accepted, then loading it fails: the zone must show the error,
// not stay green.
const failedZone = document.querySelector("#drop-zone-error");
const acceptedDrop = new Event("drop", { bubbles: true, cancelable: true });
Object.defineProperty(acceptedDrop, "dataTransfer", {
  value: { files: [new File(["x"], "kfm.sff")] },
});
failedZone.shadowRoot.querySelector(".zone").dispatchEvent(acceptedDrop);

// Backlog item 038, appended last like every section above (decision 020).
app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Icon buttons, theme switch, slider readout</h2>
  <div id="section-small-controls" style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap; max-width: 560px;">
    <wuik-button icon variant="ghost" aria-label="Move up">↑</wuik-button>
    <wuik-button icon variant="secondary" aria-label="Move down">↓</wuik-button>
    <wuik-button icon aria-label="Add">+</wuik-button>
    <wuik-button icon variant="danger-outline" aria-label="Delete">✕</wuik-button>
    <wuik-button icon variant="ghost" aria-label="Disabled" disabled>↑</wuik-button>
    <wuik-theme-switch></wuik-theme-switch>
    <wuik-theme-switch compact></wuik-theme-switch>
    <wuik-slider label="Distance" min="0" max="100" value="20" style="width: 220px;" id="slider-formatted"></wuik-slider>
    <wuik-slider label="Zoom" min="0" max="100" value="60" hide-readout style="width: 220px;"></wuik-slider>
  </div>

  <h2>Compact number inputs and search</h2>
  <div id="section-compact-inputs" style="display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; max-width: 640px;">
    <table style="border-collapse: collapse;">
      <thead><tr><th style="text-align: left; padding: 4px;">Frame</th><th style="padding: 4px;">Duration</th><th style="padding: 4px;">X</th></tr></thead>
      <tbody>
        <tr><td style="padding: 4px;">1</td><td style="padding: 4px;"><wuik-text-input compact type="number" min="1" value="4" aria-label="Frame 1 duration" style="width: 64px;"></wuik-text-input></td><td style="padding: 4px;"><wuik-text-input compact type="number" value="-12" aria-label="Frame 1 X" style="width: 64px;"></wuik-text-input></td></tr>
        <tr><td style="padding: 4px;">2</td><td style="padding: 4px;"><wuik-text-input compact type="number" min="1" value="0" aria-label="Frame 2 duration" style="width: 64px;"></wuik-text-input></td><td style="padding: 4px;"><wuik-text-input compact type="number" value="3" aria-label="Frame 2 X" style="width: 64px;"></wuik-text-input></td></tr>
      </tbody>
    </table>
    <div style="display: flex; flex-direction: column; gap: 12px; width: 240px;">
      <wuik-text-input type="search" label="Find an animation" value="walk"></wuik-text-input>
      <wuik-text-input type="search" label="Empty search" placeholder="Search…"></wuik-text-input>
    </div>
  </div>

  <h2>List rows with a second text and group headers</h2>
  <div id="section-list-navigation" style="width: 300px;">
    <div id="list-navigation-demo">
      <wuik-list-row expandable expanded heading-level="3" data-typeahead="Stance and walking"><span>Stance and walking</span><span slot="end">2</span></wuik-list-row>
      <div>
        <wuik-list-row selected>0 Standing<span slot="secondary">Played by states 0, 10 and 20</span></wuik-list-row>
        <wuik-list-row>5 Turning<span slot="secondary">Played by state 5</span></wuik-list-row>
      </div>
      <wuik-list-row expandable heading-level="3"><span>Jumping</span><span slot="end">4</span></wuik-list-row>
      <div hidden>
        <wuik-list-row>40 Jump start</wuik-list-row>
      </div>
      <wuik-list-row id="row-truncated" truncate>9000 A row with a very long name that has to be cut with an ellipsis<span slot="secondary">A second text that is long too and has to be cut as well at the edge</span></wuik-list-row>
    </div>
  </div>

  <h2>Confirmation dialog</h2>
  <div id="section-dialog-autofocus">
    <wuik-dialog id="dialog-autofocus">
      <h3 slot="heading">Leave this character?</h3>
      <p>Your changes have not been exported.</p>
      <div style="display: flex; gap: 8px; justify-content: flex-end;">
        <wuik-button id="dialog-leave" variant="danger-outline">Leave</wuik-button>
        <wuik-button id="dialog-stay" variant="secondary" autofocus>Stay</wuik-button>
      </div>
    </wuik-dialog>
  </div>
`,
);

document.querySelector("#slider-formatted").formatValue = (value) =>
  value < 50 ? "Close" : "Far";

attachListNavigation(document.querySelector("#list-navigation-demo"));

// Backlog item 039: a dialog of every kind of control, for the Tab walk of
// tests/visual/ux-geometry.spec.ts (not photographed).
app.insertAdjacentHTML(
  "beforeend",
  `
  <wuik-dialog id="dialog-tab">
    <span slot="heading">Every kind of control</span>
    <wuik-text-input id="tab-kit-input" label="Kit input"></wuik-text-input>
    <input id="tab-native-input" aria-label="Native input" />
    <wuik-button id="tab-first">First</wuik-button>
    <wuik-button id="tab-disabled" disabled>Disabled</wuik-button>
    <wuik-button id="tab-hidden" hidden>Hidden</wuik-button>
    <wuik-button id="tab-last">Last</wuik-button>
  </wuik-dialog>
`,
);

app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Compact number input in error</h2>
  <div id="section-compact-error" style="max-width: 320px;">
    <table style="border-collapse: collapse;">
      <thead><tr><th style="text-align: left; padding: 4px;">Frame</th><th style="padding: 4px;">Duration</th><th style="padding: 4px;">X</th></tr></thead>
      <tbody>
        <tr><td style="padding: 4px;">1</td><td style="padding: 4px;"><wuik-text-input compact type="number" min="1" value="0" error="Enter a number of at least 1." aria-label="Frame 1 duration" style="width: 64px;"></wuik-text-input></td><td style="padding: 4px;"><wuik-text-input compact type="number" value="-12" aria-label="Frame 1 X" style="width: 64px;"></wuik-text-input></td></tr>
        <tr><td style="padding: 4px;">2</td><td style="padding: 4px;"><wuik-text-input compact type="number" min="1" value="4" aria-label="Frame 2 duration" style="width: 64px;"></wuik-text-input></td><td style="padding: 4px;"><wuik-text-input compact type="number" value="3" error="Not a position." aria-label="Frame 2 X" style="width: 64px;"></wuik-text-input></td></tr>
      </tbody>
    </table>
  </div>
`,
);

// Backlog items 031 to 033 (tooltip and toast audits, progress and empty
// state), appended last like every section above.
app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Progress and empty states</h2>
  <div id="section-progress-empty" style="display: flex; flex-direction: column; gap: 16px; max-width: 420px;">
    <wuik-progress label="Loading files" value="30" max="120" value-text="30 of 120 files"></wuik-progress>
    <wuik-progress label="Export" value="100"></wuik-progress>
    <wuik-progress label="Saving"></wuik-progress>
    <wuik-empty-state heading="No frames yet" description="Add a frame to start the animation.">
      <span slot="icon" aria-hidden="true">◇</span>
      <wuik-button slot="actions" variant="secondary">Add frame</wuik-button>
    </wuik-empty-state>
    <wuik-empty-state description="Choose an animation in the list to edit its frames and boxes."></wuik-empty-state>
  </div>

  <h2>Toast with an action</h2>
  <div id="section-toast-action" style="display: flex; flex-direction: column; gap: 8px; max-width: 420px;">
    <wuik-toast variant="info" duration="0">Frame deleted.<wuik-button slot="action" variant="secondary">Undo</wuik-button></wuik-toast>
    <wuik-toast variant="success" duration="0">Exported 12 files.</wuik-toast>
  </div>
`,
);

// Backlog item 041 (kit 0.29): a code field, paired fields, visible labels.
app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Code field</h2>
  <div id="section-code-field" style="max-width: 520px;">
    <wuik-code-field id="code-demo" label="Script" style="--wuik-code-field-height: 11rem;" value="# A state's controllers\nChangeState{\n  value = 200\n  trigger1 = time = 12\n}\nif var(1) > 3 { name = &quot;hit&quot; }"></wuik-code-field>
  </div>

  <h2>Paired fields</h2>
  <div id="section-field-pair" style="display: flex; flex-direction: column; gap: 12px; max-width: 360px;">
    <wuik-field-pair label="Position" first="160" second="-24" min="-999" max="999"></wuik-field-pair>
    <wuik-field-pair label="Range" first-label="from" second-label="to" first="0" second="56"></wuik-field-pair>
    <wuik-field-pair label="Camera bounds" first-label="left" second-label="right" first="40" second="10" error="Left is after right."></wuik-field-pair>
    <wuik-field-pair label="Locked" first="1" second="2" disabled></wuik-field-pair>
  </div>

  <h2>Visible labels, search, panel heading</h2>
  <div id="section-visible-labels" style="display: flex; flex-direction: column; gap: 14px; max-width: 420px;">
    <wuik-slider label="Distance" show-label min="0" max="100" value="40"></wuik-slider>
    <wuik-color-picker label="Tint" show-label value="#2563eb"></wuik-color-picker>
    <wuik-text-input type="search" label="Find an animation" value="wal"></wuik-text-input>
    <wuik-text-input type="search" aria-label="Search" placeholder="Search…"></wuik-text-input>
    <wuik-panel heading-level="3"><span slot="header">A titled panel</span>Its header is a heading of level 3.</wuik-panel>
  </div>
`,
);

document.querySelector("#code-demo").highlight = (text) => {
  const tokens = [];
  const pattern =
    /(#[^\n]*)|("[^"\n]*")|(\b\d+\b)|(\b(?:if|else)\b)|(\b[A-Za-z]+(?=\{))/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last)
      tokens.push({ text: text.slice(last, match.index) });
    const types = ["comment", "string", "number", "keyword", "function"];
    const type =
      types[[1, 2, 3, 4, 5].findIndex((i) => match[i] !== undefined)];
    tokens.push({ text: match[0], type });
    last = match.index + match[0].length;
  }
  if (last < text.length) tokens.push({ text: text.slice(last) });
  return tokens;
};
document
  .querySelector("#code-demo")
  .setProblem({ line: 3, message: "Expected a number." });

// A marked line (kit 0.29.4), last on the page so that the sections above keep their place.
app.insertAdjacentHTML(
  "beforeend",
  `
  <h2>Code field, a marked line</h2>
  <div id="section-code-marked" style="max-width: 520px;">
    <wuik-code-field id="code-marked" label="State source" readonly first-line="9621" marked-line="9628" style="--wuik-code-field-height: 11rem;" value="\n[Statedef 192]\ntype = S\nctrl = 0\nanim = 191\nvelset = 0,0\n\n[State 191, 1] ;Freeze animation until PreIntro is over\ntype = ChangeAnim\ntrigger1 = RoundState = 0\nvalue = 191\n\n[State 191, 2]\ntype = ChangeState\ntrigger1 = time = 30\nvalue = 3109"></wuik-code-field>
  </div>
`,
);

document.querySelector("#code-marked").highlight = (text) => {
  const tokens = [];
  const pattern =
    /(;[^\n]*)|(\[[^\]\n]*\])|(\b\d+\b)|(^[A-Za-z0-9.]+(?= *=))/gm;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last)
      tokens.push({ text: text.slice(last, match.index) });
    const types = ["comment", "keyword", "number", "function"];
    const type = types[[1, 2, 3, 4].findIndex((i) => match[i] !== undefined)];
    tokens.push({ text: match[0], type });
    last = match.index + match[0].length;
  }
  if (last < text.length) tokens.push({ text: text.slice(last) });
  return tokens;
};

// Backlog item 046: a long block marked far down, set up before it is on the page (as a popup does).
const farLines = Array.from({ length: 400 }, (_, index) => {
  if (index % 5 === 0) return `; ${index + 1}`;
  return `value = ${index + 1}`;
});
const farField = document.createElement("wuik-code-field");
farField.id = "code-marked-far";
farField.setAttribute("label", "Far down");
farField.setAttribute("readonly", "");
farField.setAttribute("first-line", "907");
farField.setAttribute("marked-line", "1207");
farField.style.setProperty("--wuik-code-field-height", "11rem");
farField.setAttribute("value", farLines.join("\n"));
farField.highlight = document.querySelector("#code-marked").highlight;
const farSection = document.createElement("div");
farSection.id = "section-code-marked-far";
farSection.style.maxWidth = "520px";
farSection.append(farField);
document.querySelector("#section-code-marked").after(farSection);
