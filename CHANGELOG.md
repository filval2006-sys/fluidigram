# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.6.0] - 2026-12-01

### Removed
- The *Renumber the tags from 1* button of the project panel: it was a one-off tool for projects created before tags started at 1.

### Fixed
- A line could be created, branched or reconnected to a component or port that does not exist.

### Added
- **Pneumatic ball valves.** Two new symbols with a piston actuator: spring return (one air port, rest state NC/NO written next to it) and double acting (two air ports).
- **5/2 pilot solenoid valve.** Two squares with the standard arrows, five ports (A, B, P, and the exhausts R and S) in two versions: solenoid + spring or double solenoid.
- **Two levels: fluid system and actuation.** A panel on the canvas lists the two levels like layers in a video editor: the eye shows or hides one, the padlock keeps it visible but not editable (dimmed, not clickable). The new-line bar is split into Fluids, Air and Signals, follows what can be edited, and the control-air tubing has its own size (default Ø6 mm). The air level is the control-air lines, the pilot valves and what only they touch (the air bottle), plus the wiring of the pilot valves; sensor wiring stays with the process.
- **Export in sections.** The exported document is the whole drawing first, then the fluid system and then the actuation (control air). Each section repeats the drawing with the other level faded to a low opacity, its own legend and its own bill of materials; the sheets are numbered through the whole document and the title block names the section. The export window lets you choose which sections to include (`export.sections`, all by default); when the drawing has no actuation only the overview is exported, so existing files export as before.
- **Spring-loaded pressure regulator.** The library now has the spring-loaded regulator (spring with adjusting arrow) next to the dome-loaded one, which gets an optional dome connection.
- **Line type follows the ports.** Connections are of a kind: control air (actuator ports of the pneumatic valves, pilot valves, regulator dome) or process (the valve body of a pneumatic valve); the others take either. A line drawn from or to an air port is always control air with the control-air tubing size, a line on a process port is never control air, and an air port cannot be joined to a process port (not even by dragging the end of a line or branching). The line being drawn shows its real type before you release, and the checks flag a wrong type if it is changed by hand.
- **Control-air handling.** Port B of the pilot valve may stay free (single-acting actuator). A line drawn from or to an air port is automatically a control-air line; the checks flag an air port wired to oxidizer or fuel, exhausts of the pilot valve may stay open, and pilot valves do not appear in the valve states of the operating phases.

## [0.5.2] - 2026-10-13

### Changed
- **Thicker, size-aware lines.** Pipes were too thin, especially in PDF exports. Lines are now thicker overall and their stroke grows with the pipe size (e.g. Ø2 mm thinner than Ø12 mm), so different pipe sizes can be told apart. Electrical signals stay thin.
- **Pipe labels no longer sit on the lines.** The fluid/size text keeps clear of the pipe stroke whatever its thickness; when the full text does not fit on a short segment, only the size is shown.
- **Legend, bill of materials and tables redone.** One shared table grid: column and row lines meet exactly at the cell borders, group headers span the full width, optional columns (description, size, max pressure, notes) appear only when used, and a page of rows always ends above the title block (it used to run into it). The legend gets rows sized to their content, wrapped names, and a compact layout so that every symbol and fluid fits even on A4. Title block and revisions table have a uniform outline.
- **Three export sizes, decided automatically.** The export window offers *Small*, *Normal* and *Large*; the program picks the scale, the number of sheets and the text sizes for the best result. Small keeps the diagram on as few sheets as possible with compact (still legible) texts, Normal balances sheet count and size (a diagram that fits on one sheet at 40% stays on one sheet, with texts enlarged to remain legible), Large makes the diagram and texts big and uses more sheets when needed. This replaces the old layout options and keeps the settings simple.
- **Readable exports.** Texts on the drawing (tags, pipe labels, sheet-continuation arrows) are enlarged when the drawing is shrunk to fit the sheet, so on paper they stay legible (tags 3 mm and pipe labels 2.4 mm when the drawing fits at full size; up to 2.2× larger when it is shrunk). Labels are placed so they never overlap each other, lines or symbols: tags try more positions around their component, and a pipe label that finds no free spot is left out. Legend, bill of materials, valve-state tables, title block and revision table use larger text and roomier rows. The automatic layout now fits a schematic on one sheet down to a smaller scale (A4 30%, A3 40%, A2 50%; was 60% for all), because the enlarged texts stay legible; only larger drawings are split. The legend column is narrower on small sheets.

## [0.5.1] - 2026-10-08

### Changed
- The macOS installer text now says that the app is visible to every user of the Mac while projects and settings stay in each user's account.
- Maintenance release, also used to test the in-app update from 0.5.0.

## [0.5.0] - 2026-10-08

### Added
- **In-app updates.** Settings → Updates checks for a newer version (manually, and automatically once a day unless turned off); a red dot on the Settings button shows when one is out. *Update now* downloads, verifies the signature, installs and restarts the app. The updates are signed with a project key (not an Apple/Microsoft certificate).
- A *What's new* button opens the release notes of the new version.

### Changed
- **Installers keep a single copy that can replace itself.** macOS: always `/Applications` (password asked once), replaces the previous version, hands the app to the installing user and removes a duplicate left in `~/Applications`. Windows: per user (no administrator rights); it warns if an older copy installed for all users exists and says how to remove it.
- The update check is the only network request the app makes; it is described in Settings and the README.

## [0.4.0] - 2026-10-07

### Added
- **Two work steps, Design and Operation.** A steps bar switches between drawing the diagram (with the bill of materials) and describing its operating phases; each step has its own Export.
- **Operation step:** phase strip, per-phase valve states (open / closed / unspecified) set with buttons or by clicking the valve in the diagram, *All closed* / *All open* / *Clear*, rename / reorder / delete phases, a typical hybrid-rocket phase set, and a table of all phases.
- **Operating phases PDF:** one page per phase with colored valve badges, faded unsupplied lines, a phase timeline and a written state table, plus a summary matrix. PDF, SVG and PNG, Italian or English, color or black and white.
- **Interface in English and Italian**, following the system language and changeable in Settings → Language; the native menu follows it.
- New check: valves without a state in a phase.
- Windows: own document icon for `.fluidigram` files.

### Changed
- The Checks panel shows only real problems; optional *suggestions* (trapped volumes, size mismatches, lines without a size) are off by default.
- Any warning can be ignored and restored; the choice is saved in the project file.
- Phases moved from a side panel to their own step.
- Unified control styling (height, radius, spacing) across toolbar, step bar and panels.
- Internal: English code base and documentation, dead code removed, large UI files split, lint in CI, Dependabot, issue and pull-request templates.

### Fixed
- Wrongly reported "trapped volume" warnings no longer appear by default.
- `npm run version:set` now updates `Cargo.lock` too.

## [0.3.0] - 2026-10-07

### Added
- Home page with recent files, unsaved-work recovery and a pinned Home tab.
- Document icon for `.fluidigram` files (macOS and Windows).
- Guided installers: macOS `.pkg` and Windows setup wizard.

### Changed
- The `.fluidigram` type is declared as plain data, so Finder shows the icon instead of a text preview.
- macOS releases ship only the `.pkg`.

## [0.2.1] - 2026-10-07
### Changed
- Installer wizards, first-launch instructions and release notes in English and Italian.

## [0.2.0] - 2026-10-07
### Added
- Editable, grouped bill of materials (also in the PDF), sensors mounted on vessels and chamber, declared open port ends, quick valve replacement, native menu bar, autosave of text fields, footer credit and About dialog.

## [0.1.0] - 2026-10-01
### Added
- First version: editor, symbol library, automatic routing, checks, valve states per phase, PDF/SVG/PNG export, IT/EN drawings.

[Unreleased]: https://github.com/filval2006-sys/fluidigram/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/filval2006-sys/fluidigram/compare/v0.5.2...v0.6.0
[0.5.0]: https://github.com/filval2006-sys/fluidigram/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/filval2006-sys/fluidigram/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/filval2006-sys/fluidigram/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/filval2006-sys/fluidigram/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/filval2006-sys/fluidigram/releases/tag/v0.2.0
