---
name: inventory-dashboard-ui
description: Restyle the Inventory app's Next.js UI into a calm, light SaaS dashboard (sidebar, ⌘K search, card grid). Use for any UI, layout, styling or component redesign task in this app.
---

# Inventory dashboard UI redesign

## Goal

Make the frontend look and feel like `reference.png` in this folder, which is a screenshot of a
business-banking dashboard: light gray sidebar, white canvas, cards with thin borders,
one accent color and a lot of whitespace.

Copy **only the layout and feel**. Never copy the reference product's name, logo, icons,
illustrations or proprietary fonts. Use our own product name ("Inventory"), lucide icons and Inter/Geist.

`reference.png` is for internal reference only. Never import it, copy it into `frontend/`,
or ship it in the app. It sits outside the Docker build context (`frontend/`), so keep it there.

## Stack facts (checked in the repo, do not assume otherwise)

| Thing | Where / what |
|---|---|
| App root | `frontend/` (all commands run from here) |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | **Tailwind v4**, CSS-first. There is **no `tailwind.config`**. Theme mapping lives in `@theme inline { … }` in `app/globals.css` |
| Tokens | `app/design-system/mac-tokens.css` (imported by `globals.css`). Defines `--mac-*` raw tokens and maps them to shadcn vars (`--background`, `--primary`, `--sidebar`, …) for `:root` and `.dark` |
| shadcn | `components.json`: style `new-york`, `cssVariables: true`, baseColor `neutral`, css `app/globals.css` |
| Theme | `next-themes` `ThemeProvider` in `app/layout.tsx` (`attribute="class"`, `defaultTheme="system"`); Settings has a light/dark/system toggle |
| Font | currently `Poppins` via `next/font/google` in `app/layout.tsx` (`--font-poppins`) |
| Icons | `lucide-react` |
| Charts | `recharts` 2.15 is installed |
| Toasts | `sonner` `<Toaster>` in `app/layout.tsx` |
| `cn()` | `@/lib/utils` (**not** `@/utils`, which is the Supabase client folder). It uses `extendTailwindMerge` with the token classes; **when you add a token class in `@theme` (text size, radius, shadow, container, spacing, color), register it there too**, or `cn()` keeps both conflicting classes. `lib/utils.ts` is the one styling file in `lib/` that UI work may change |

### Folders

- `app/page.tsx`: renders `<InventoryApp/>`. The main app is **one route with view state**:
  `?view=dashboard | all-items | low-stock | folder&folderId= | settings` and `selectedItem=`.
- `app/ai-search/page.tsx`: chat search route (`AiSearchPage`).
- `app/auth/*`: login, signup, verify-email (restyle last and lightly; never touch auth logic).
- `components/inventory/`: app components:
  - shell: `app-shell.tsx`, `sidebar.tsx`, `toolbar.tsx`, `content-window.tsx`, `folder-tree.tsx`
  - home: `dashboard.tsx`, `dashboard-folder-drawer.tsx`
  - items: `item-grid.tsx` (grid/list), `item-detail-panel.tsx` (side panel), `item-form-dialog.tsx` (add/edit dialog)
  - search: `ai-search-page.tsx`, `chat-search-result-card.tsx`
  - other: `folder-form-dialog.tsx`, `delete-dialog.tsx`, `settings.tsx`, `loading-skeleton.tsx`
  - orchestrator: `inventory-app.tsx` (state + data loading; **edit only its JSX/classNames**)
- `components/ui/`: shadcn primitives already present: alert-dialog, badge, button, card, checkbox,
  dialog, dropdown-menu, input, label, scroll-area, select, separator, sheet, skeleton, switch, textarea.
- `lib/`: data and logic (`api-client.ts`, `inventory-store.ts`, `use-chat-search.ts`,
  `chat-search-types.ts`, `inventory-mappers.ts`, …). **Off limits** (see golden rules).

### Commands (from `frontend/`)

- Build (also type-checks): `npm run build`
- Lint: `npm run lint` (`eslint .`). **Note:** `eslint` and `eslint-config-next` are not in
  `package.json` or `node_modules` right now, so lint fails until they are installed. Do not add them
  silently. Report it and ask whether to add them as devDependencies. Until then, `npx tsc --noEmit`
  and `npm run build` are the gates.
- Dev server: `npm run dev` (http://localhost:3000).
- Add shadcn components: `npx shadcn@latest add <name>`. Still missing and expected to be needed:
  `command`, `popover`, `tooltip`, `chart`, `avatar`, `toggle-group`, `sidebar`.
  Their Radix/cmdk deps are already installed. After adding:
  - check that generated files import `cn` from `@/lib/utils`, and fix any `@/utils` import;
  - `sidebar` also generates `hooks/use-mobile.ts` and may append CSS vars to `globals.css`.
    Review that diff and merge the vars into the token files instead of keeping duplicates;
  - re-run the build.

## Golden rules

1. **UI only.** Never change API calls, data fetching, auth, Supabase code, middleware, or
   search/RAG logic (`lib/*`, `utils/supabase/*`, `middleware.ts`, `app/auth/callback`, `backend/`).
   Do not change props contracts that carry data, state handlers in `inventory-app.tsx`, or the
   `?view=` URL scheme. If a design change seems to need any of that (e.g. turning item detail into
   its own route, a real notifications feed, a price filter that the store doesn't support),
   **stop and ask**.
2. **Incremental:** tokens → shell → pages → components. The app must build after every step.
   Commit-sized steps; never leave the app half-migrated between steps.
3. **Reuse** existing components. Prefer Tailwind + shadcn/ui (Card, Button, Badge, Command,
   Popover, DropdownMenu, Sidebar, Skeleton, Tooltip, Chart). Restyle a primitive once in
   `components/ui/*` instead of overriding it in every caller.
4. **No magic numbers.** Use tokens and Tailwind scale values that map to them only. No raw hex,
   no `shadow-[...]` with literal values, no arbitrary `px` in classNames unless that value is a token.
5. **Accessible:** text contrast ≥ 4.5:1 (see the contrast notes below), visible focus rings
   (`--ring`), everything reachable by keyboard, `aria-label` on every icon-only button, and
   `aria-current="page"` on the active nav item.
6. **Keep dark mode working.** The target is light-first, but `.dark` must keep matching values for
   every new token so the Settings theme toggle doesn't break.
7. Keep layouts RTL-safe (logical props: `ms-`, `pe-`, `start-`, `end-`), as the existing code does.

## Step 0: audit and plan (always first)

Before editing, read the files the task touches and post a short plan in chat:
what changes, which files, which shadcn components get added, risks.
**If the plan touches more than about 10 files, wait for approval before starting.**

## Design tokens

Define them as CSS variables in `app/design-system/mac-tokens.css` (rename or rework the `--mac-*`
set; keep it one source of truth). Map them to the shadcn variables and expose them to Tailwind via
`@theme inline` in `globals.css`.

| Token | Value | shadcn / Tailwind mapping |
|---|---|---|
| `--bg` | `#FFFFFF` | `--background` → `bg-background` |
| `--bg-subtle` | `#F8F9FB` | `--sidebar`, `--muted`, `--secondary` → `bg-sidebar`, `bg-muted` |
| `--surface` | `#FFFFFF` | `--card`, `--popover` → `bg-card` |
| `--border` | `#E6E8EC` | `--border`, `--input`, `--sidebar-border` |
| `--text` | `#17191F` | `--foreground` |
| `--text-muted` | `#5E6573` | `--muted-foreground` |
| `--text-faint` | `#9AA0AB` | new `--color-faint` → `text-faint` |
| `--accent` | `#4F5BD5` | `--primary`, `--ring`, `--sidebar-primary`, `--chart-1` |
| `--accent-soft` | `#EEF0FD` | new `--color-accent-soft` → `bg-accent-soft` |
| `--success` | `#1F9D55` | new `--color-success` |
| `--danger` | `#D64545` | `--destructive` |
| `--warning` | `#C98A0B` | `--warning` |

Watch the name clash: shadcn's `--accent` means the *hover background* (used by ghost buttons and
menu items). Map shadcn `--accent` to a neutral hover gray (e.g. a slightly darker `bg-subtle`), and
keep the brand color on `--primary`. Never let two different "accent" colors appear.

Remove or neutralize the extra multi-color `--stat-*` tokens. The rule is **one accent color**;
stat icons become neutral (`text-muted-foreground`) or accent.

**Folder colors (user decision):** folder colors are user data, not UI chrome. Keep them, but only as
small 8px round dots (`size-2 rounded-full`, inline `style={{ backgroundColor: folder.color }}`) next
to folder names. Never use a folder color for backgrounds, borders, text or buttons.

**Contrast notes (measured on white):** text 17.6, muted 5.9, accent 5.5 (4.9 on accent-soft) pass.
These fail 4.5:1 as text: faint 2.6, success 3.5, danger 4.4, warning 3.0. So:
- `text-faint`: only for placeholders, disabled text, chart axis ticks and decorative separators.
  Section labels ("Workflows", 12px) use `text-muted-foreground` unless the user accepts faint.
- success/danger/warning: use for icons, dots, delta arrows, badges with a soft tinted background
  plus a darker text shade, or pair them with a text label in `--text`. Never as small body text
  on their own. If a darker "-text" variant is needed, propose it and ask first.

**Radius:** cards 12px (`rounded-xl`), buttons/inputs 10px, nav items 8px (`rounded-lg`), pills and
icon buttons `rounded-full`. Set `--radius` so the shadcn scale yields these, and add a named token
for the 10px control radius instead of an arbitrary value.

**Elevation:** cards have **no shadow**, only a 1px `border-border`. Popovers, dropdowns, the command
dialog and toasts use one token: `--shadow-popover: 0 8px 24px rgba(16,24,40,.08)`. Remove
`shadow-[var(--mac-shadow-*)]` from cards, `ContentWindow` and `ItemDetailPanel`.

**Font:** swap Poppins for Inter (or Geist) via `next/font` in `app/layout.tsx` and update
`--font-sans` in `globals.css`. Weights 400/500 only (no 600/700 anywhere, so replace
`font-semibold`/`font-bold`). Numbers (qty, price, counts, values) use `tabular-nums`.

**Type scale** (as tokens/utilities):
page title 24/400 · card title 15/500 · big value 24–28/500 · body 14/400 ·
labels 13 muted · section labels 12 (see contrast notes).

**Spacing:** 4px grid. Card padding 20 (`p-5`), card gap 20–24 (`gap-5`/`gap-6`),
page padding 32–40 (`px-8`–`px-10` at `lg+`, `px-4` on mobile).

**Icons:** lucide-react, 16px (`size-4`), `strokeWidth={1.5}`. Set it once (shared wrapper or a
consistent prop), not ad hoc.

## Layout shell

```
┌───────────────┬──────────────────────────────────────────────────────────────┐
│ [▣] Inventory ˅│  [🔍 Search or ask anything…           ⌘K]  [Add item ˅] (🔔) (●) │
├───────────────┤                                                              │
│ ▸ Home        │  Welcome, Jane                                               │
│   All items 42│  (● Add item) (New folder) (Import CSV) (Ask AI)             │
│   Folders   ˅ │                                                              │
│   Tags        │  ┌──────────── hero metric ──────────┐ ┌──── Folders ─────┐  │
│   Insights    │  │ Inventory value          [📈|▦]   │ │ ▢ Kitchen    $1.2k│  │
│               │  │ $48,210                           │ │ ▢ Garage     $900 │  │
│ Workflows     │  │ Last 30 days ˅        ↗ +4% ↘ -1% │ │ ▢ Office     $640 │  │
│   Import      │  │ ~~~~~~~~ area chart ~~~~~~~~~~~~  │ │ (+3) View all     │  │
│   Low stock 3 │  └───────────────────────────────────┘ └───────────────────┘  │
│   Settings    │  ┌─ Low stock ─┐ ┌─ Recently added ─┐ ┌─ Missing info ─┐     │
│               │  │ stat row     │ │ stat row         │ │ stat row       │     │
│               │  │ ──────────── │ │ ──────────────── │ │ ────────────── │     │
│ 240px         │  │ footer View ›│ │ footer    View › │ │ footer  View › │     │
│ bg-subtle     │  └──────────────┘ └──────────────────┘ └────────────────┘     │
│ border-e      │  Activity …                                                  │
└───────────────┴──────────────────────────────────────────────────────────────┘
```

**Sidebar** (`components/inventory/sidebar.tsx`, possibly on shadcn `Sidebar`):
- Width 240px as a token (replace `--mac-sidebar-width` 256 and the hardcoded `lg:ms-64` / `lg:ms-16`
  offsets in `inventory-app.tsx` and `app/ai-search/page.tsx`), `bg-sidebar`, `border-e border-border`.
- Top: workspace switcher (app mark + "Inventory" + chevron, DropdownMenu). Our own mark only.
- Nav items 36px tall, `rounded-lg`, 16px icon + 14px label: Home, All items (count badge),
  Folders ˅ (collapsible, reuses `folder-tree.tsx`), Tags, Insights.
- Section label "Workflows": Import, Low stock alerts (count badge), Settings.
- Active item = light gray pill (`bg-sidebar-accent`), text `--text`. No accent-filled nav items.
- Wire items only to views/routes that already exist (`dashboard`, `all-items`, `folder`,
  `low-stock`, `settings`, `/ai-search`). Tags / Insights / Import have no view yet: render them
  disabled with a "Soon" tooltip, or ask before adding anything. Do not invent data.
- Below `lg`: becomes a drawer (Sheet), opened from a hamburger icon button in the top bar.
  Keep the existing collapse behaviour (`use-sidebar-collapsed`) working, or ask before dropping it.

**Top bar** (replace/restyle `toolbar.tsx`, page title moves into the content):
- Wide search input (10px input radius) with a `⌘K` `<kbd>` hint.
  Clicking it or pressing ⌘K / Ctrl+K opens a shadcn **Command dialog** that hosts the
  natural-language chat search. It uses the existing `useChatSearch` hook **unchanged**;
  `app/ai-search` stays as the full-page version.
- "Add item ˅" outline split button: main part opens the existing `ItemFormDialog`, the chevron opens a
  DropdownMenu (New folder → `FolderFormDialog`, Import CSV → disabled/ask).
- Round notification icon button (`aria-label="Notifications"`) → Popover feed. Only show data that
  already exists (e.g. low-stock items); otherwise show the "No updates" empty state.
- Avatar (initials from `getCurrentUserDisplayName`) → DropdownMenu (Settings, Sign out using the
  existing sign-out handler).

**Welcome row:** "Welcome, {firstName}" (24/400) from the existing display name; below it a row of pill
quick actions (`rounded-full`, 36px): first is solid accent (**Add item**), then soft/outline pills:
New folder, Import CSV, Ask AI (opens the ⌘K dialog). Wraps or scrolls horizontally on mobile.

## Card patterns

- **Hero metric card** (e.g. Total inventory value): label 13 muted + big value 24–28/500 tabular;
  "Last 30 days ˅" range DropdownMenu; up/down deltas (↗ success icon, ↘ danger icon, text in
  `--text`); chart/table ToggleGroup (icon buttons with aria-labels); shadcn Chart (Recharts)
  `AreaChart`: accent stroke 1.5–2px, soft accent gradient fill to transparent, **no gridlines**,
  faint x-axis ticks, no y-axis. Table mode shows the same series as rows.
  Only use series the app can derive from existing data (e.g. value by `createdAt`). If it needs
  history the data model doesn't have, ask; don't fake numbers.
- **List card (Folders):** title + icon actions (`+`, `⋮`), 44px rows: folder icon/colour dot,
  name, right-aligned value or count (tabular). Ends with a "+N View all" row (round `+N` chip).
- **Summary cards** (3-up grid at `lg`, 1-up on mobile): title + round icon action, a stat row
  (label 13 muted over value), `Separator`, footer with secondary info and a "View ›" accent link.
- **Popover feed:** header "Updates" + "mark all read" icon button, divider, list or centered
  "No updates" empty state. Uses `--shadow-popover`, 12px radius.

## Page mapping

| Page | Where | Target |
|---|---|---|
| Home | `dashboard.tsx` (`?view=dashboard`) | Welcome row → hero metric (2/3) + Folders list card (1/3) → 3 summary cards: Low stock, Recently added, Missing info (items missing image/price/SKU, computed client-side from loaded items) → Activity list |
| All items | `item-grid.tsx` + toolbar (`all-items`, `low-stock`, `folder`) | Toolbar: filter dropdowns for folder / tag / price, sort, grid/table ToggleGroup. Grid cards: 4:3 image (placeholder icon on `bg-muted`), name, tags (Badges), qty + price tabular, low-stock dot. Table: 44px rows. Filters reuse existing filter/sort state; if price filtering needs new logic, ask |
| Item detail | `item-detail-panel.tsx` | Two columns when wide (image + meta left; fields, tags, stock, dates right). One column in the narrow side panel / on mobile. Keep it a panel unless approval is given for a route |
| Add / Edit | `item-form-dialog.tsx` | Centered card, `max-w-[640px]` as a token, image dropzone (existing upload handler and 512 KB limit unchanged), grouped fields, sticky footer with Cancel / Save |
| Chat search | `ai-search-page.tsx`, `chat-search-result-card.tsx`, new ⌘K dialog | Command dialog: input, AI answer block above result rows, result rows (thumb, name, folder, qty), skeleton loading, empty state with clickable example queries |
| Settings / Auth | `settings.tsx`, `app/auth/*` | Token restyle only |

## Required states (every data surface)

- **Loading:** `Skeleton` shaped like the final content (update `loading-skeleton.tsx` to the new shell).
- **Empty:** icon (lucide in a soft round chip), title, one-line hint, one action button.
- **Error:** inline message with a Retry button that calls the existing loader (e.g. `loadData`).
  Don't add new fetch logic.
- **Hover:** subtle background (`hover:bg-muted`), no shadows or scale. Focus: ring token.

## Process for every step

1. Say which files will change.
2. Make the change.
3. From `frontend/`: run `npm run lint` (see the eslint note above) and `npm run build`. Fix all errors.
4. Check at **1440 / 1024 / 390** widths and compare with `reference.png`. Use the local demo mode
   (see `SETUP.md` → "Local demo mode"): `docker compose -f docker-compose.dev.yml up -d` from the
   repo root, then `scripts/dev-mock/dev-frontend.sh`. It logs in as the seeded mock user
   "Jane Demo"; never use the owner's personal account. Screenshot with headless Chrome or
   puppeteer-core (installed in the scratchpad, not the project) and check for console errors and
   content clipped past the right edge. Chat search without `OPENAI_API_KEY` still answers
   filter and summary questions.
5. Summarize: what changed, what's left, anything that needs a decision.

## Final checklist

- [ ] One accent color (`#4F5BD5`) only; no leftover blue/purple/amber stat colors
- [ ] No card shadows; only popovers/menus/dialogs/toasts use `--shadow-popover`
- [ ] Consistent radius (12 / 10 / 8 / full) and padding (card 20, gap 20–24, page 32–40)
- [ ] Inter/Geist at 400/500 only; tabular numbers everywhere
- [ ] ⌘K / Ctrl+K opens the command search; Esc closes it; results are keyboard navigable
- [ ] Loading, empty, error and hover states exist on every data surface
- [ ] Whole app usable by keyboard; icon buttons have aria-labels; contrast ≥ 4.5:1
- [ ] Sidebar becomes a drawer below `lg`; no horizontal scroll at 390
- [ ] Dark mode still renders correctly
- [ ] No changes in `lib/`, `utils/`, `middleware.ts`, auth or `backend/`
- [ ] No third-party names, logos, icons or fonts; `reference.png` not shipped
