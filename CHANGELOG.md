## 5.0.0 — 2026-12-30

- One menu for every product, in the metal of its own icon. It unfolds from a card, a line or a tab, and messages are part of it.
- Sync, off by default: a product keeps its records the same on several devices through a small service you run yourself. The service and how to set it up are in `sync/`.
- What a product remembers about its menu is in the script manager instead of every site's own storage.
- The shared code is a third of its former size.

## 3.19.4 — 2026-12-30

- Report a Problem tells GitHub only the product and its version. A short report goes to your clipboard, for you to read and paste.
- The update check is anonymous: your GitHub cookies stay out of it.
- Reports take page paths and more kinds of sign-in data out of messages, and Reset All Settings says so when your userscript manager kept something.

## 3.19.3 — 2026-12-28

- Shopify Store drawers show the shopping bag icon, like the other stores, instead of a gear.
- A new icon: a crimson cauldron.

## 3.19.2 — 2026-12-03

- Diagnostics readability scans parse colours and layered backdrops without creating per-node canvases or walking product menus.

## 3.19.1 — 2026-12-01

- Error reports leave out sign-in tokens and device IDs.
- Diagnostics stay quick when a page logs very long messages.

## 3.19.0 — 2026-12-01

- Drag an open menu's left edge to set its width; double-click the edge, or choose a Menu Size, to go back.
- On touch screens, switches are larger and text fields no longer make iPad zoom in.
- Update cards stay open while you point at or tab into them, keep clear of the iPad home bar, and drop the small heading above the title.
- Pressed buttons share the on-switch highlight, and error reports leave out quoted text, page paths and long numbers.

## 3.18.4 — 2026-11-30

- Licensed under the MIT License.

## 3.18.3 — 2026-11-25

- Site themes use the menus' charcoal with each product's colour instead of Slate Blue.

## 3.18.2 — 2026-11-21

- Removed hovertips that only repeated a control's label.

## 3.18.1 — 2026-11-21

- On Reddit, Thread is a tab on the right edge like on other sites, instead of a button in the left rail.
- On Reddit, every product tab stacks on the right edge and they drag up and down together.

## 3.18.0 — 2026-11-20

- Each product is a tab on the right edge of the window instead of a badge in the corner.
- Several products stack as tabs; the shared launcher remains only where a top bar has room for one icon.
- Tabs drag up and down together, and Shift+drag changes their order.

## 3.17.4 — 2026-11-14

- On Kick, product icons sit in Kick's top bar, like on Twitch.
- Twitch and Kick share the same top-bar placement.

## 3.17.3 — 2026-11-14

- WARD's tile in the shared launcher is green, matching its menus and gem.
- The launcher's update mark for WARD uses the same green.

## 3.17.2 — 2026-11-13

- WARD's menu colour is green, matching its new emerald gem.
- The green keeps at least 4.5:1 contrast on the menu panel in Light and Dark.

## 3.17.1 — 2026-11-13

- Changelog cards show every release note in full; long changelogs scroll in the card, inside the window.
- The notes list no longer has its own short scroll area from the old card format.

## 3.17.0 — 2026-11-13

- Shared menu labels are in Title Case, such as Report a Problem, What's New and Needs Attention.
- Menu options keep their place when a product changes only the capitalisation of a label.

## 3.16.0 — 2026-11-13

- Remove createFloatingNotice, which no product used, and other unused internals and a stale source file.
- Floating notices from an older Core copy on the same page are still placed beside the launchers.

## 3.15.1 — 2026-11-13

- An update card shown inside an open menu waits its turn when the menu closes, so two products' cards never draw in the same spot.
- In Light, menu select lists and scrollbars are light too.

## 3.15.0 — 2026-11-13

- Remove the retired PRISMA and SHIFT from the shared launcher, its order, colours and product links.
- The shared launcher order is now Dropper, WARD, Thread.

## 3.14.1 — 2026-11-13

- Let a product keep its menu open longer when it is left alone, never less than 15 seconds; Dropper uses a minute.
- PRISMA, WARD and Thread keep their 15-second menu timer.

## 3.14.0 — 2026-11-12

- Remove the floating page-actions bar; its actions stay in each product's menu.
- On Twitch, give each product its own plain icon in the top bar instead of a shared launcher, and fall back to the shared launcher when the bar has no room.
- Drop hover tips from settings that explain themselves, including Menu size, Menu theme and Show diagnostics.

## 3.13.0 — 2026-11-12

- Turn product menus into filing cabinets: each section is a drawer with its icon on the front, one opens at a time, and the menu reopens on the last one used.
- Use a charcoal menu theme with each product's own highlight colour; site colours stay Slate Blue.
- Keep the shared launcher order when a product is switched off or added, and stop rewriting it on every page change.

## 3.12.2 — 2026-11-12

- Give update and changelog notices one layout in every product: a button-style GitHub release control, even spacing and a flat panel.

## 3.12.1 — 2026-11-12

- Use sentence-case wording in update notices, changelog notices and launcher update labels.

## 3.12.0 — 2026-11-11

- Refresh the shared menu with borderless header buttons, a clearer side rail and separate Settings and System icons.
- Keep Diagnostics on one row with Show and Copy, and outline Reset all settings until it is armed.
- Use sentence-case labels across shared controls.
- Check for the shared launcher less often on idle pages.

## 3.11.0 — 2026-11-02

- Use Slate Blue Light, Dark or System across product menus and site themes.
- Follow device appearance changes in System mode and migrate retired palettes.
- Standardize product-only screenshots with collapsed groups and current changelog notices.

## 3.10.5 — 2026-10-26

- Restore separate rounded-square outlines around header buttons.
- Simplify shared-menu documentation and remove unused repository assets.

## 3.10.4 — 2026-10-25

- Fit dropdowns and entry fields to their contents while retaining full native choices.
- Keep menus clear of launchers at the original three widths.
- Keep suite pause effective when page storage fails and retain controls across cached-page returns.

## 3.10.3 — 2026-10-24

- Use a compact sidebar with the original Standard, Compact and Mini widths.
- Keep menu actions, themes and color modes together with less empty space.

## 3.10.2 — 2026-10-23

- Make menu and launcher regression checks wait for settled layouts and tolerate subpixel rounding.
- Keep routine consumer checks focused on maintained products.

## 3.10.1 — 2026-10-23

- Allow products to supply manager-aware stylesheet injection for Site colors under restrictive page policies.
- Preserve the existing style path for consumers that do not supply an injector.

## 3.10.0 — 2026-10-22

- Add optional site colours: six palettes (Default, Indigo, Blue, Green, Red and Gray) with light and dark variants, a shared Site colors control and one scoped page style per product.
- Follow the site's own light or dark mode and remove every page change when switched off.

## 3.9.10 — 2026-10-20

- Separate Reset All Settings from the other System controls.
- Keep Reset last in the shared System menu guidance.

## 3.9.9 — 2026-10-20

- Keep diagnostics and reset actions directly accessible in System.
- Retire SHIFT from routine maintenance and new installation packs while preserving compatibility with existing installations.
- Keep shared menus and themes independent of SHIFT.

## 3.9.8 — 2026-10-20

- Unifies compact product menus with support and reset inside System.
- Adds Thread to the shared suite and places its circular launcher beside Reddit’s native navigation handle.
- Keeps setting help, diagnostics and inline options contained at narrow menu sizes.

## 3.9.7 — 2026-10-18

- Adds compact sidebar menus, inline settings and keyboard-accessible help within the menu.
- Offers Standard, Compact and Mini layouts with tighter controls and readable diagnostics.
- Keeps floating progress cards stable by excluding them from their own placement obstacles.

## 3.9.6 — 2026-10-17

- Uses one parsed copy of injected menu styles while keeping stylesheet editing and fallback support.
- Adds readable native dropdown option colors to shared menus.

## 3.9.5 — 2026-10-16

- Defers menu arrangement, base styles and panel observers until the menu first opens, reducing initial memory use.
- Preserves menu styling and safely handles menus destroyed before their first open.

## 3.9.4 � 2026-10-16

- Release and test workflows now run only when requested.
- Removes automatic consumer releases and required verification chains.

## 3.9.3 — 2026-10-14

- Keeps the launcher clear of floating site controls whose button role is on a shadow host, including when their shadow content contains only text or spans.

## 3.9.2 — 2026-10-14

- Keeps the launcher clear of a site's sign-up or chat bar on pages that scroll inside the page instead of the window, such as Twitch at phone width. Also keeps it clear of a site's floating button drawn inside a shadow root, such as a store's shopping assistant.

## 3.9.1 — 2026-10-13

- Keeps the launcher in its corner on sites with a sticky sidebar, such as Reddit, instead of moving it up to avoid the sidebar's links.
- Makes scrolling those sites smoother: the launcher's check for site buttons it must avoid now costs about a quarter as much.

## 3.9.0 — 2026-10-12

- Replaces the launcher grid with one launcher per page: the leading product's icon with a count of the others, opening a row of every running product.
- Places the launcher in Twitch's top bar, between search and the icons, and in the bottom-right corner everywhere else.
- Shows update markers and Dropper's progress ring on the launcher, and shows update cards from several products one at a time.
- Moves the launcher to the corner while theater mode covers Twitch's top bar, and back afterwards, without polling.
- Keeps every product reachable in the open launcher row when a site or product re-shows its launcher.
- Keeps launcher styles for products that build their menu after registering, which also restores WARD's guard against site dialog backdrops.
- Names pending updates and progress on the launcher for screen readers, and draws the progress ring on the launcher outline so it reads as one border, readable on light and dark pages.
- Keeps the corner launcher and its row clear of the page scrollbar.
- Opens update cards below a reserved strip under the top bar, such as Dropper's progress strip, instead of over it.

## 3.8.5 — 2026-10-12

- Opens second-level menu sections as rows that lead to a detail view with Back; Escape also goes back.
- Keeps System Status on the System home view and shows setting rows flat with light dividers.
- Shows a compact progress panel at the top of the menu and moves each product tagline to a menu footer.

## 3.8.4 — 2026-10-12

- Sorts a pre-release version, such as 3.8.2-beta.1, below its release, and ignores build metadata when comparing versions.

## 3.8.3 — 2026-10-11

- Hardens semantic version comparison to safely handle version prefixes, pre-release tags, and differing segment lengths.

## 3.8.2 — 2026-10-11

- Section tabs are announced by the word they show (Look, Protect).
- Launchers move clear of fixed site controls, such as chat buttons and header links, without changing their saved position.
- Ordinary page content, including apps that scroll inside a full-window container, never moves the launchers.

## 3.8.1 — 2026-10-10

- Copy Diagnostics and Report a Problem list hard-to-read text and anything covering the page, for every product.
- Records element names and colors only, never page text.

## 3.8.0 — 2026-10-09

- Redesigns the shared menu: sections are tabs, inner pages are a second row of tabs, and groups are always-open cards.
- Neutral surfaces with each product's accent, a compact header with a live status line, and clear primary and destructive buttons.

## 3.7.9 — 2026-10-09

- Report a Problem fills in the GitHub issue with a short summary (versions, manager, browser, site, changed settings, recent errors and activity) and copies the full diagnostics.
- Removes the menu footer.

## 3.7.8 — 2026-10-09

- Shares one stylesheet across components and checks it paints once per page, instead of forcing a full style recalculation for every component.
- Delivers page changes in small chunks, so busy pages stay responsive.
- Reads presentation state only from elements that carry it.

## 3.7.7 — 2026-10-09

- Recognizes quiet releases, so products can show only the update badge for them.
- Adds a shared check for whether every skipped release was quiet.
- Checks for updates every 12 hours instead of every 15 minutes.

## 3.7.6 — 2026-10-08

- Gives each menu category a distinct, meaningful icon.
- Tightens typography and reduces panel width and spacing while preserving every control and setting.
- Keeps readable text, menu-size preferences, compact tabs, and each product color.

## 3.7.5 — 2026-10-08

- Matches the approved Lean menu proportions, header, flat surfaces, section navigation, compact tabs, controls, and footer.
- Preserves every existing control and setting, each product color, readable menu sizes, and System last.

## 3.7.4 — 2026-10-08

- Gives menus a lighter layout with subtle section dividers and softly filled tabs.
- Keeps every existing control, setting, and product color, with consistent spacing and readable text.

## 3.7.3 — 2026-10-07

- Organizes related menu settings into compact tabs, with System last.
- Keeps your selected tab during menu refreshes and supports keyboard navigation.

## 3.7.2 - 2026-10-07

- Verifies all four ExtraPotions products together before publishing shared updates.
- Strengthens checks for menus, settings resets, and product compatibility.

## 3.7.1 - 2026-10-06

- Makes menu labels and captions easier to read at every size.
- Aligns dropdowns, toggles, buttons, and section headings with consistent spacing.
- Gives menus more room while keeping each product's signature colors.

## 3.7.0 - 2026-10-06

- Adds an opt-in grouped System layout: an always-open Status card with its recovery action, Recent activity, a Support group with Copy Diagnostics first and Report a Problem, and a Reset group confirmed by a second tap inside the menu instead of browser dialogs.
- Report a Problem includes the product's current status line, with links and addresses removed.
- Diagnostics reports include product state, environment, and UI details once instead of repeating them.
- Products keep the current System layout until they opt in.

## 3.6.1 - 2026-10-04

- Keep System focused on status, diagnostics, reporting issues, menu preferences, and resetting the current product.
- Open a GitHub issue with a prefilled product and version template.
- Require two confirmations before clearing product data.

## 3.6.0 - 2026-10-03

- Preserve every product menu's signature colors when several products are installed.
- Choose Standard, Large, or Extra Large menus for ExtraPotions on a site.
- See a clear status, reason, and safe recovery action in System.
- Pause repeatedly failing page features until a deliberate retry.

## 3.5.1 - 2026-10-02

- Make small menu text easier to read, including notices, version badges, and diagnostic details.
- Use consistent sizes for labels and controls across ExtraPotions menus.

## 3.5.0 - 2026-10-02

- Adds System > Site control to pause ExtraPotions page features together on a site.
- Supports persistent pauses and temporary pauses that resume automatically.
- Keeps launchers available and preserves each product's individual enabled choice when resuming.

## 3.4.13 - 2026-10-01

- Prevents diagnostic resource summaries from exposing URL-shaped initiator values as object keys; unknown initiators are grouped under `other`.
- Redacts URL-shaped object keys throughout shared diagnostics so keys cannot bypass the same privacy filtering applied to values.
- Adds browser regression coverage for URL-shaped keys and resource initiators while preserving safe aggregate performance counts.

## 3.4.12 - 2026-10-01

- Removes the retired Full, Compact and Narrow sizing branches from the shared runtime and styles. Menus use one canonical preferred size and clamp to available viewport space.
- Replaces the obsolete width-mode helper with `menuWidth()` for native and custom product surfaces; no width presets or width preference controls are exposed.
- Reports viewport-clamped sizing in diagnostics and tests actual viewport sizes rather than unsupported product modes.

## 3.4.11 - 2026-10-01

- Makes the shared support control carry its own canonical stylesheet, including the heart icon and donation panel, into custom product menus.
- Restores support-button presentation in Dropper without reintroducing private product CSS. Native Core menus use the same styling source.
- Adds computed-style checks for all four product menus and standalone custom shells at full, compact and narrow widths.

## 3.4.10 - 2026-10-01

- Adds a behavior-only menu controller so custom product surfaces use the same outside-press protection, one-open-menu coordination and inactivity timer as Core-native menus.
- Core-native menus now delegate those interactions to the shared controller. Custom surfaces do not need to replace their markup, styles or progress-card geometry.
- Exposes timer state for diagnostics and explicit deadline enforcement after background timer throttling; controller disposal releases listeners and only its own menu marker.

## 3.4.9 — 2026-10-01

- Every product menu now closes when you click outside it. A dropdown you are using keeps it open, and products can hold it open for their own reasons, such as an unfinished import.
- Install Update links now always point at the latest published release, never at unreleased code on the main branch.
- Adds a check that finds product code redoing jobs Core already does, so products cannot drift away from Core unnoticed.

## 3.4.8 — 2026-10-01

- Fixes update and changelog notices overlapping an open menu in short windows: when there is no room to stack the notice beyond the menu, it now sits beside the menu, on its left.
- Extends the menu and notice stacking tests to short windows, with realistic menu and notice sizes, at both launcher anchors.

## 3.4.7 — 2026-09-30

- While Dropper's progress card is showing, every product menu opens directly above it, sharing its right edge, and below it when the launchers sit in the top half of the window.
- Stacks update and changelog notices beyond the open menu, or directly above the progress card when no menu is open, so nothing covers the card or a launcher.
- Adds ExtraPotionsCore.placeNotice so every product places its notices the same way.

## 3.4.6 — 2026-09-30

- Opens every product menu beside the launcher grid, lined up with the launcher you clicked, so menus no longer open over or behind launchers.
- Keeps menus clear of Dropper's progress card, and falls back to opening above or below the grid when the window is too narrow.
- Keeps the open menu above every other launcher, whatever order the products loaded in.
- Adds checks that fail if an open menu is covered by or overlaps any launcher, in Core's tests and in the four-product suite check.

## 3.4.5 — 2026-09-30

- Lets you drag any launcher to move the whole launcher group up or down the right edge again; Shift+drag or Alt+Arrow keys reorder launchers.
- Keeps launcher dragging working on pages such as Twitch that stop pointer events.
- Stacks all launchers in the right-hand column while Dropper's progress card is showing, so none sits underneath it.
- Moves launcher dragging, placement, and reset into Core so every product, Dropper included, shares one implementation.

## 3.4.4 — 2026-09-29

- Marks every stylesheet Core injects as owned by ExtraPotions with an empty first rule, so theming tools can recognize them without a list of product names.
- Adds ExtraPotionsCore.isOwnedSheet(sheet) for products and tests.
- Adds local commands to run the tests in an installed browser and to run the combined four-product check.

## 3.4.3 — 2026-09-29

- Verifies automatic Core rollout to Dropper, SHIFT, WARD, and PRISMA now that the rollout token is configured.
- Changes no product behavior.

## 3.4.2 — 2026-09-29

- Simplifies every product menu so it centers on the product: one menu width, and the menu always uses its product theme.
- Removes the Edit menu editor and section drag handles. Sections are ordered by category (Main, Appearance, Advanced, System) and submenus start collapsed.
- Products drop their Menu width, Menu theme, and Menu notifications settings.

## 3.4.1 — 2026-09-29

- Adds a manifest-discovered full-suite browser gate that rebuilds and runs Dropper, SHIFT, WARD, and PRISMA together before Core changes are accepted.
- Makes fresh launcher order deterministic from the Core suite contract instead of persisting userscript injection timing, while preserving explicit user rearrangement.
- Adds event-driven consumer rollout support for exact Core release tags, with the existing scheduled synchronization retained as a fallback.
- Removes Dropper-specific DOM selectors and legacy --dropper-* variable fallbacks from the shared Core foundation/runtime.
- Moves duplicated Dropper progress, campaign, inventory, eligibility, queue, and stream UI styling out of Core so product-specific presentation remains owned by Dropper.
- Keeps candidate-Core verification green across all four consumers and the combined coexistence browser test.
- Makes release publication resilient to concurrent generated-artifact commits from the independent Core build workflow.

## 3.4.0 — 2026-09-28

- Makes the Core suite manifest authoritative for product inventory, roles, capabilities, root IDs, menu profiles, launcher priorities, theme priorities, presentation phases, and compact shared-state schemas.
- Derives consumer synchronization, consumer verification, compatibility inventory, diagnostics inventory, and visual-audit coverage from that single validated suite contract instead of repeating product lists in Core tooling.
- Centralizes the shared theme catalog and floating update/changelog notice chrome in Core while removing product-specific palette inspection, theme observers, launcher overrides, provenance aliases, lifecycle style exclusions, and WARD-only shell layout.
- Uses stable Core-owned surface selectors and neutral shared provenance throughout the common foundation while retaining only documented compatibility fallbacks required by existing consumers.
- Validates suite root IDs and exposes them through the generated Core contract so shared tools can locate product surfaces without hard-coded product branches.
- Confirms Core builds successfully and passes Core verification plus injected consumer verification for Dropper, SHIFT, WARD, and PRISMA.

## 3.4.0-dev.18 — 2026-09-28

- Moves the canonical ExtraPotions suite contract into one Core-owned JSON source shared by runtime generation and build metadata.
- Adds roles, suite priorities, capabilities, presentation phases, and compact-state schemas to the generated Core manifest.
- Eliminates duplicated hard-coded suite metadata from the runtime source.
- Adds regression coverage proving the source contract, generated manifest, and browser runtime remain identical.

## 3.4.0-dev.17 — 2026-09-28

- Upgrades the shared Product compatibility card to use Core suite-health and interoperability data.
- Shows each running product's version, Core version, health, and latest safe-state age from one Core-owned UI.
- Shows shared DOM and navigation observer ownership and reports interoperability conflicts alongside legacy compatibility checks.
- Replaces the older local-only compatibility control without requiring product-specific menu changes.

## 3.4.0-dev.16 — 2026-09-28

- Adds target-level Core presentation-state events with exact changed DOM roots and no page text in the serialized payload.
- Tags presentation changes with the active shared presentation phase so consumers can distinguish normal ordered batches from manual or out-of-band changes.
- Deduplicates no-op presentation writes and exposes an optional presentation-state observer API.
- Lets PRISMA rescan only a WARD-revealed subtree after manual reveal/restore without duplicating normal WARD → SHIFT → PRISMA batch work.

## 3.4.0-dev.15 — 2026-09-28

- Adds one Core-owned cross-realm navigation observer for ExtraPotions products on the same page.
- Routes lifecycle navigation subscriptions through the shared broadcaster instead of independently wrapping history in every product bundle.
- Deduplicates route notifications by URL and assigns a shared navigation epoch and transition kind.
- Keeps the previous realm-local history/popstate/hashchange implementation as a compatibility fallback for older Core runtimes.
- Adds shared navigation-observer state to interoperability diagnostics.

## 3.4.0-dev.14 — 2026-09-28

- Marks shared suite events and retained suite state as `shared-dom-advisory` coordination data, not an authorization boundary.
- Adds Core-owned suite-state subscriptions that deliver the latest retained state immediately and then meaningful updates.
- Lets later-loaded products consume current peer state without waiting for another product transition.
- Keeps privileged site actions outside the shared DOM state/event trust model.
- Merges suite interoperability health into the existing product compatibility report while preserving legacy duplicate, protocol, and launcher checks.

## 3.4.0-dev.13 — 2026-09-28

- Defines Core-owned compact state schemas for Dropper, SHIFT, WARD, and PRISMA.
- Rejects unknown state fields, missing required fields, invalid counts, invalid percentages, and non-token status values before publication.
- Keeps product state contracts queryable through the existing Core suite contract.
- Prevents future shared-state drift from accidentally exposing identifiers or product-private payloads.

## 3.4.0-dev.12 — 2026-09-28

- Adds latest compact product state to Core suite health and diagnostics.
- Reports state type, timestamp, and age alongside capability/presentation health for each observed product.
- Includes the shared safe-state registry in exported interoperability diagnostics.
- Keeps diagnostic state limited to the non-identifying payloads published through Core.

## 3.4.0-dev.11 — 2026-09-28

- Persists the latest compact suite-state snapshot in the shared Core coordinator so later-loaded products can query current state.
- Adds product-filtered suite-state snapshots and latest-state lookup across separately bundled userscript realms.
- Caps persisted state payloads at 4096 bytes and marks coordinator state as ExtraPotions-owned.
- Keeps the persisted state registry limited to the non-identifying JSON payloads published through Core.

## 3.4.0-dev.10 — 2026-09-28

- Makes Core-owned suite and presentation registration idempotent across repeated product bootstrap calls.
- Emits interoperability registration events only when observed product metadata actually changes.
- Preserves metadata refresh when product version, Core version, role, priority, capabilities, or presentation phases change.
- Avoids duplicate suite events when products re-register diagnostics after their launcher host becomes available.

## 3.4.0-dev.9 — 2026-09-28

- Adds a Core-owned deduplicated suite-state publisher for product interoperability.
- Canonicalizes state payload key order before comparison so semantically identical snapshots do not re-emit.
- Keeps state events JSON-only and product-neutral, allowing consumers to expose compact status without passing live objects or page text.
- Prepares Dropper, SHIFT, WARD, and PRISMA to publish interoperable runtime state through one shared channel.

## 3.4.0-dev.8 — 2026-09-28

- Makes product diagnostics registration the single bootstrap point for Core-owned interoperability metadata.
- Automatically registers each known product's suite role/capabilities and presentation phases from the Core contract.
- Removes the need for products to repeat suite and presentation registration blocks.
- Keeps Dropper out of the general page-presentation pipeline while retaining its flagship suite role.

## 3.4.0-dev.7 — 2026-09-28

- Enforces Core presentation phases during shared DOM scheduler execution instead of treating phase order as metadata only.
- Batches changed roots per phase and uses synchronous phase barriers so WARD classification/visibility completes before PRISMA annotation on the same mutations.
- Keeps existing dedicated observers for attribute-sensitive consumers and preserves the public per-root observer API.
- Infers scheduler phase from the Core-owned product contract while allowing explicit phase overrides.

## 3.4.0-dev.6 — 2026-09-28

- Makes Core the single source of truth for product role, suite priority, capabilities, and presentation phases.
- Adds a public suite-contract lookup for interoperable products and diagnostics.
- Lets products register by ID/version only instead of duplicating Core-owned interoperability metadata.
- Keeps product-specific lifecycle capabilities and engine behavior in each product.

## 3.4.0-dev.5 — 2026-09-28

- Adds suite interoperability state to Core diagnostics.
- Diagnostics now include observed suite products and capabilities, presentation-provider order and phases, and shared page-observer owner/protocol/epoch.
- Keeps interoperability diagnostics metadata-only and excludes page text or product-private content.

## 3.4.0-dev.4 — 2026-09-28

- Preserves mutation roots and mutation types in the shared page-observer broadcaster.
- Routes Core DOM schedulers through the shared observer when attribute observation is not required.
- Lets WARD and PRISMA share one page MutationObserver while retaining their existing root batching and character-data behavior.
- Keeps attribute-observing schedulers on the dedicated compatibility path.

## 3.4.0-dev.3 — 2026-09-28

- Adds ancestor-aware presentation-state lookup and a shared cross-product visibility check.
- Allows SHIFT and PRISMA to honor WARD hide/collapse state without importing WARD internals.
- Keeps dimmed content available for downstream presentation and annotation.

## 3.4.0-dev.2 — 2026-09-28

- Adds a deterministic presentation pipeline: observe, classify, visibility, theme, annotate, then product UI.
- Adds cross-product presentation-provider discovery and lightweight semantic state on shared DOM elements.
- Adds a single page-level mutation broadcaster so multiple ExtraPotions products can react to DOM changes without each requiring its own page MutationObserver.
- Keeps presentation and observer APIs additive; product engines remain unchanged until they opt into the new contracts.

## 3.4.0-dev.1 — 2026-09-28

- Starts the ExtraPotions interoperability layer without changing product engines.
- Adds a cross-sandbox suite registry and capability discovery for Dropper, SHIFT, WARD, and PRISMA.
- Adds a serialized suite event channel and shared page-context helper for future product coordination.
- Records the product-line priority as Dropper (flagship), SHIFT, WARD, then PRISMA while leaving user launcher arrangement unchanged.
- Existing diagnostics registration now also publishes each running product into the suite registry.

## 3.3.17 — 2026-09-28

- Preserves a Core-owned submenu after the user opens it during a menu arrangement refresh.
- Prevents shared layout normalization from immediately re-collapsing navigation targets such as SHIFT site/profile controls.
- Adds regression coverage for user-opened submenu persistence while keeping initial submenu state collapsed.

## 3.3.16 — 2026-09-28

- Adds Core-owned Main, Appearance, Advanced, and System menu category primitives.
- Classifies current SHIFT, PRISMA, WARD, and Dropper sections centrally without moving product-specific controls into Core.
- Keeps existing menu order and hidden-section storage keys compatible while grouping the arrangement editor by shared category.
- Makes Core-created submenus collapsed by default and tags them for shared menu behavior.
- Adds full, compact, and narrow width regression coverage for shared menu arrangement and nested disclosures.

## 3.3.15 — 2026-09-28

- Lets Core-owned product services resolve the consumer version lazily during bootstrap.
- Preserves version-scoped update caching once the product version becomes available.
- Prevents the Core-services migration from aborting consumers that define their version after shared bootstrap.
- Uses package.json as the single Core version source when generating the runtime bundle.

## 3.3.14 — 2026-09-28

- Adds a Core-owned product-services factory for lifecycle, diagnostics, and release-update plumbing.
- Prepares SHIFT, PRISMA, and WARD to remove duplicate diagnostics and update wrapper modules on the next Core rollout.
- Keeps product engines and product-specific error handling declarative in each consumer.

## 3.3.13 — 2026-09-27

- Makes exp-core the canonical owner of shared ExtraPotions UI and runtime infrastructure, with Core-native provenance and public shared-service APIs.
- Removes the legacy Dropper-to-Core extraction and synchronization paths, and treats Dropper as a downstream Core consumer like SHIFT, PRISMA, and WARD.
- Requires every consumer to pin and byte-verify a published exp-core artifact, with ownership tests preventing product-local reimplementation of shared infrastructure.
- Centralizes Core-driven consumer rollout in exp-core so a released Core change is synchronized, rebuilt, tested, patch-versioned, and published by each consumer automatically.

## 3.3.12 — 2026-09-27

- Adds the shared themed outer menu border across ExtraPotions products.
- Keeps palette-specific border treatment inside the shared Core instead of duplicating product CSS.
- Adds regression coverage for the themed menu shell border.

## 3.3.11 — 2026-09-27

- Lets every launcher move left, right, up, or down within the shared grid.
- Persists launcher order and supports Alt+Arrow keyboard reordering.

## 3.3.10 — 2026-09-27

- Adds distinct raised and inset surfaces so menus retain visible depth across every palette.
- Derives accessible link, focus, and accent-text colors without changing established theme identities.
- Preserves compatible seven-token palettes while publishing the expanded semantic palette contract.

## 3.3.9 — 2026-09-26

- Compacts System menus and keeps menu width controls together on one row.
- Groups existing menu preferences consistently while preserving saved settings.
- Removes automatic Settings Backup and its restore controls.
- Adds a Bitcoin donation option with address copying and wallet support.

## 3.3.8 — 2026-09-26

- Adds section rearranging and visibility controls under System while preserving shared recovery tools.
- Keeps menus and long controls inside the available viewport.
- Refreshes the product guide with a horizontal screenshot gallery and linked license badges.

## 3.3.7 — 2026-09-26

- Adds bounded local settings journals and shared backup/restore controls.
- Shows current-page product versions and warns about duplicate instances or mixed core versions.
- Updates the verified Dropper UI reference to 3.3.5.

## 3.3.6 — 2026-09-26

- Coordinates launcher menus across independent product bundles without passing cross-realm objects.
- Provides the default ExtraPotions donation control, including custom product headers.
- Pins the shared UI reference to Dropper 3.3.4.

## 3.3.5 — 2026-09-26

- Adds realm-local JSON settings copies for Firefox userscript sandboxes.
- Avoids repeated chevron mutations while menus are idle.
- Pins shared UI extraction to the Dropper 3.3.3 release. Twitch earning logic stays in Dropper.

## 3.3.4 — 2026-09-26

- Adds a product-neutral text-gradient helper that protects gradient backgrounds and text clipping from host-page background overrides.
- Keeps foreground colors, motion, forced-colors behavior, and cleanup under product control.
- Integrates the helper into PRISMA 3.1.0 while preserving the pinned Dropper reference.

## 3.3.3 — 2026-09-26

- Isolates non-modal launcher backdrops from site dialog styling, preventing full-page covers while preserving real modal backdrops.
- Cleans up backdrop protection when a launcher is unregistered and covers constructable stylesheet and fallback paths with regression tests.
- Preserves the pinned Dropper 3.3.2 reference and generates the bundle manifest version from the package version.
