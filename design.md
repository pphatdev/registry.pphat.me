# Design System & Architecture Guidelines: `icons.pphat.me`

`icons.pphat.me` is a modern, developer-first Vector Icon Studio and Registry Explorer built with **Next.js 16**, **React 19**, **Tailwind CSS v4**, and **`@pphatdev/registry`**.

---

## 🎨 1. Design Identity & Aesthetics

### A. Color Palette & HSL Tokens
The application utilizes a dark/light responsive color palette defined with HSL CSS custom variables in `globals.css` with `@theme inline` in Tailwind CSS v4:

| Token | Light Mode (Default) | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `hsl(150 20% 99%)` | `hsl(212 22% 6%)` | Main viewport & canvas backdrop |
| `--foreground` | `hsl(200 20% 10%)` | `hsl(210 20% 96%)` | Primary text & icon defaults |
| `--card` / `--popover` | `hsl(0 0% 100%)` | `hsl(212 20% 9%)` | Cards, panels, dialogs (`bg-card`) |
| `--primary` | `hsl(162 88% 26%)` | `hsl(158 64% 52%)` | Brand accent (Emerald), active states, badges |
| `--accent` | `hsl(156 55% 94%)` | `hsl(160 40% 13%)` | Soft mint hover / selected fills |
| `--ring` | `hsl(162 80% 32%)` | `hsl(158 64% 52%)` | Focus outlines |
| `--muted` | `hsl(160 14% 95%)` | `hsl(212 16% 13%)` | Background fills for controls & pills |
| `--muted-foreground` | `hsl(200 8% 38%)` | `hsl(212 10% 66%)` | Secondary text |
| `--border` | `hsl(160 12% 88%)` | `hsl(212 14% 18%)` | Subtly defined component boundaries |
| `--destructive` / `--warning` / `--success` | red / amber / green | brighter variants | Status colors |
| `--code*` | same in both themes | same in both themes | Code & terminal surfaces: `bg-code`, `bg-code-header`, `border-code-border`, `text-code-foreground`, `text-code-muted` |

### B. Typography
- **Display & UI Font**: `Plus Jakarta Sans` (`font-sans`).
- **Code & Monospace**: `JetBrains Mono` (`font-mono`).

### C. Visual Effects & Glassmorphic Utilities
- **Glass Panels**: `.glass-panel` utility applies backdrop blur (`backdrop-blur-xl`), subtle borders, and glassmorphic translucency.
- **Ambient Radial Backlight Glow**: Components feature multi-layered radial blur glows (`bg-primary/15 rounded-none blur-2xl`) lighting up on hover.
- **Animations**:
  - `animate-ripple`: Concentric expanding ripple rings (`scale(0.8)` to `scale(2)`).
  - `animate-ping`: Live status indicator dot pulsing effect.
  - `animate-pulse-slow`: Subtle opacity breathing effect (`pulse-slow 3s infinite`).

---

## 🚀 2. Hero Section Concepts

### A. Home Page Hero (`HeroSection.tsx`)
- **Navbar (`Header.tsx`)**: One square, always-dark glass bar with neutral corner brackets and no wordmark: `01 HOME`, `02 ICON`, `03 DOC`, `04 BLOG`, a divider, then theme and GitHub buttons. The active page gets a muted fill and a 2px brand-green indicator on its bottom edge; on hover a neutral indicator grows in. By default the bar is centered at the top of the screen. **On home, on screens ≥1312px (82rem) wide and ≥680px tall** (the `dock:` custom variant), while the hero is on screen, the same bar is rotated 90° counter-clockwise about its top-left corner and parked 24px from the left edge, vertically centered (its measured width sets `--nav-w`), as a 48px rail that matches the old rail: text reads bottom to top, Blog at the top down to Home, then the theme and GitHub buttons at the bottom, with the indicator on the left edge. To get there the rail layout puts the icon group at the start of the bar and the indicator on its top edge; those parts fade out for 150ms while they switch, and the icons counter-rotate to stay upright. When the hero's bottom edge scrolls past the top of the screen the bar moves in two steps: it **swings** up into a horizontal bar at the top-left (450ms, `rotate` + `top`), then **slides** right to the top center (500ms, `left` + `translate`). Scrolling back plays it in reverse: slide back to the corner, then swing down. **While the Playground section spans the middle of the screen**, the bar goes to a matching rail on the right edge: it slides to the top-right corner, then swings down (pivoting on the bar's bottom-right corner). The bar itself stays at -90°, like the left rail, with the theme and GitHub buttons at the bottom. **Only the menu links** are flipped 180°, with no animation of their own: they switch instantly halfway through the swing, while the bar is diagonal, so on the right rail they read top to bottom: Home at the top down to Blog, with the indicator on the right (outer) edge. The icons stay upright through every step. Leaving the Playground reverses it: the bar swings up (the links flip back mid-swing) and slides to the center. **Moves are queued**, so the bar stays smooth while the page scrolls toward a section (fast scrolling, or a smooth jump to an `id` like `#playground`): a new position must hold briefly (140ms × `k`) before the bar reacts, a move never starts while the previous one is still running, and left ⇄ right always goes through the top bar. **Move speed follows scroll speed**: as each move starts, the recent scroll speed `v` (px/ms, smoothed, 0 after 250ms of stillness) sets a duration multiplier `k = clamp(1.3 / (1 + 0.35·v), 0.35, 1.3)`. Every slide, swing and delay, and the settle wait, is multiplied by `k`. A page that has stopped gets a relaxed move (about 1.2s), a normal wheel scroll about the base speed (about 0.9s), and a fast fling or section jump the quickest (about 0.3s). In-page jumps scroll smoothly (`scroll-smooth`, instant under reduced motion) and stop 80px below the top (`scroll-pt-20`) so the section heading clears the bar. Reduced motion makes it instant. The rail ends 72px from the edge, so it needs that much side margin beside the 72rem content, which sets the 82rem threshold.
- **Dark-only hero**: `HeroSection` carries the `dark` class, which scopes the dark theme tokens to the hero. It looks the same whether the site is in light or dark mode. `TechField` reads its colors from its own canvas, not from `<html>`, so the scoped tokens apply to it.
- **Hero color rule**: Brand green (`--primary`) is limited to the registry logo mark, the navbar and status lights. Payload types each have their own color: icons violet `#a78bfa`, components sky `#38bdf8`, skills amber `#fbbf24`. Everything else (brackets, borders, prompts, editor chrome, backdrop) is neutral.
- **Blueprint HUD backdrop (`TechField.tsx`)**: The hero background is a neutral canvas (`--muted-foreground`/`--border`, no brand green). It draws a blueprint grid with major lines every 4 cells, `+` marks where they cross (no in-between dots), drawn at 30% strength. Marks within 150px of the pointer brighten (they do not move or grow), and dashed crosshair lines with an `X 0000 · Y 0000` readout follow the cursor. Short signal streaks run along the major grid lines, cells on those lines briefly flash, and numbered rulers run down both side edges. It runs at about 30fps only while on screen and while the tab is visible, re-tints when the theme changes, and stays static under reduced motion.
- **Visual-only hero**: no visible title block. A screen-reader-only `<h1>` (`@pphatdev/registry Documentation`) and description stay in place for SEO and accessibility.
- **Registry Flow Visual (`RegistryFlow.tsx`)**: The hero's main visual, a hub concept with soft, rounded shapes (it deliberately breaks from the square `rounded-none` style used elsewhere). Three GitHub repos (`icons`, `components`, `skills`) feed into a glowing circular **registry hub** along curved SVG paths. A gradient stream then carries files into a window labelled **~/my-app**, where each file lands in the tree and its code appears as a preview. A command card under the hub shows `❯ pphat add …` with step pills (fetch → transform → write). The visual loops through icon / component / skill examples in five phases. Labelled packets ride the paths using SMIL `animateMotion`, started with `beginElement()`. Small background particles flow all the time and the orbit rings rotate. On desktop it sits on a fixed-aspect stage (1000×470); on mobile it stacks vertically. It pauses offscreen and respects `prefers-reduced-motion`.
- **Terminal Stream Showcase (`TerminalShowcase.tsx`)**: Moved to its own section directly below the hero. Real-time simulated terminal output window featuring reactive `useEffect` session replay on package manager changes, play/pause controls, and an inline borderless live stream status dot indicator.

### B. Icons Page Hero (`Hero.tsx`)
- **Title**: `Beautiful & Customizable Icons Library`.
- **Floating Background Assets**: Animated random vector icons (`sparkles`, `code`, `command`, `zap`, `shield`, `globe`).
- **Dynamic Command Runner**: Quick copy CLI box supporting `npx @pphatdev/registry add <iconname>`, `pnpm dlx @pphatdev/registry add <iconname>`, and `bunx @pphatdev/registry add <iconname>`.

---

## 💎 3. Explore Icons & Customizer Architecture (`ClientIconGrid.tsx`)

The Explore Icons section is built around a responsive 2-column layout pairing a **sticky sidebar controller** with a **dynamic vector asset grid**:

### A. Left Sidebar: Sticky Customization Controller
- **Category Filter Panel**:
  - Filter pills for `All Icons`, `Brands`, and `Regular` categories with live count badges.
- **Icon Customizer Panel**:
  - **Size Controller**: Precision slider (`16px` to `96px`) + **1-Click Size Presets** (`24px`, `32px`, `48px`, `64px`).
  - **Stroke Width Controller**: Precision slider (`0.5px` to `3px`) + **1-Click Stroke Presets** (`1px`, `1.5px`, `2px`, `2.5px`, `3px`).
  - **Color Customizer**: Integrated color picker, uppercase Hex code input field, 1-click **Reset Color** trigger, and active color ring swatches.

### B. Redesigned Vector Icon Cards (`IconCard`)
- **Glassmorphic Floating Container**: `bg-background/80 dark:bg-[#0d1117]/90 border border-border/60 backdrop-blur-xl`.
- **Ambient Backlight Glow**: Dual ambient radial glows (`primary/15` and `emerald/10` blurs) that dynamically illuminate the card background on hover.
- **CAD/Artboard Viewport Stage**: Dark vector artboard viewport (`bg-muted/20 dark:bg-zinc-950/70`) with subtle border lighting on hover (`group-hover:border-primary/40`).
- **Category & Dimension Tags**: Upper row pill badges displaying category (`BRANDS` / `REGULAR`) and active render dimension (`48px`).
- **Interactive `<Get />` Action Pill**: `font-mono` icon title paired with a `<Get />` code button that triggers the export drawer (`CopyDrawer.tsx`).

---

## 🖥️ 4. Playground Workbench (`InteractivePlayground.tsx`)

The home Playground section (`id="playground"`) uses the same tech style as Quickstart and Features: a `// playground` label, a plain h2 ("Tune an icon, take the code"), a two-cell readout (`registry` icon count, `output` file extension), then one bracketed **workbench** panel. Square corners, hairline borders, mono uppercase labels, and almost no brand green (only the "ready" status light).

### A. Layout
- **Title strip**: `WORKBENCH / icons/<category>/<name>` path plus a ready/loading status light.
- **Full width**: the header stays in the 72rem container, but the workbench spans the page with `px-4`/`sm:px-6`, and `dock:px-24` (96px) on rail screens so it clears the right nav rail.
- **Three panes** (`lg:grid-cols-[240px_1fr_280px]`, `xl:grid-cols-[280px_1fr_320px]`; stacked on mobile):
  - **Library**: a `/ search icons` input, then up to 40 matching registry icons as rows (list 480px tall) (glyph, name, `br`/`rg` tag). The selected row gets a muted fill and a left bar. Glyphs prefetch for the first 14 results. Footer shows `shown / matches` and an `all icons →` link. On mobile the list scrolls sideways.
  - **Stage**: always dark (`dark` class, `bg-code`). The toolbar shows the zoom (the icon is drawn up to 224px, at most 8×), `pixels` and `keylines` toggles, and a CAD / checker switch. **Rulers** on the top and left edges measure the artboard in icon pixels: the artboard span is shaded, with a tick per pixel (every 2px when zoomed below 3×) and numbers every 4px (8px above 24px). Dashed crosshairs run through the artboard center. Two corner label blocks show `viewBox` (rounded to one decimal) and `scale` (`1px → 3.5px`) on the left, and category, name and `rotate` on the right. The artboard has corner brackets, a `W × H` tag below it, an optional **pixel grid** (one cell per real pixel; on by default) and optional **keylines** (dashed circle and square plus diagonals). A docked **preview row** under the canvas has five cells with the icon at its real 16/24/32/48/64px (click to pick; the selected one gets a top bar), a `light` cell (24px on `#f4f6f8`) and an `in ui` cell (16px inside a button with the icon name). A footer readout shows `W`, `H`, `R` and `FILL`.
  - **Inspector**: numbered groups `[01] size` (16–64), `[02] rotate` (0/90/180/270), `[03] color` (current + 5 swatches), `[04] format` (Next.js / Nuxt / SVG), each a square segmented control with its value on the right. Footer has `reset` and the category.
- **Output** (full width, dark): a file tab (`<name>.<ext>`), line count and copy button, the highlighted code (max 16rem tall, scrolls), and a `$ pphat add-icon <name> -f <format>` command with a copy button.

---

## ⚡ 5. Real-Time Dynamic Code Generation

`icons.pphat.me` generates live code output matching the active state:

1. **PascalCase Naming**: Converts hyphenated icon identifiers (`arrow-right`) to component names (`ArrowRightIcon`).
2. **Inner Vector Path Injection**: Injects exact `<path>`, `<circle>`, or `<polygon>` SVG elements per selected icon.
3. **Dynamic Attributes**: Automatically updates `width`, `height`, `color`, `strokeWidth`, and transform rotation attributes (`style={{ transform: 'rotate(90deg)' }}`).

---

## 📘 5b. FAQ as a Technology Handbook (`FaqSection.tsx`)

The home FAQ (`id="faq"`) reads like a technical manual, in the same square, hairline, mono-label style as the other home sections, with almost no brand green.
- **Side rulers (`SideRulers.tsx`)**: the same numbered rulers as the hero backdrop run down both side edges: a tick every 24px, and every 96px a longer tick with a 4-digit pixel label (`0096`, `0192`, …), all in `--muted-foreground` at 30%. Labels hide below `md`. The component is reusable in any `relative` section.
- **Left, sticky on desktop (`lg:top-24`)**: a `// handbook` label, the h2 "The registry handbook", and a short intro. Below it, a bracketed **contents** panel lists each entry as `01 Install ······ setup` (number, short title, dotted leader, category tag), with an `NN / NN open` counter. Clicking an entry opens it and scrolls to it. The panel's footer reads `rev v1.5.1` (from the package), `license MIT` and `entries 05`. Under it, an `appendix · full FAQ →` link goes to `/faq`.
- **Right**: one bracketed list of numbered entries. Each row shows `NN`, the question, its category tag, and a square `+` / `−` toggle. An open entry gets a muted fill and a left bar. Its answer shows inline code chips and a dark **reference block** (`ref NN`) with either shell commands (`$ …`), HTTP sources (`GET …`), or a small spec table (flags → file types → targets; license/account/API key). Entries open and close with a grid-rows height transition; all are open by default.

## 🌐 6. Footer Architecture (Khmer-DateTime Style)

The application footer (`Footer.tsx`) follows the clean, modern layout inspired by `khmer-datetime.pphat.me`:

- **Ambient Background Glow**: Radial emerald lighting blur (`bg-primary/10 blur-[100px]`).
- **Top Gradient Beam**: Center-aligned horizontal beam divider line (`via-border`).
- **Glassmorphic Badge Pill**:
  - **Created by / PPhat**: Features the GitHub profile avatar (`https://github.com/pphatdev.png`) with smooth grayscale-to-color transition and title `Senior Front End Developer`.
