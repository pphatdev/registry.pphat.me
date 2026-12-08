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
- **Navbar (`Header.tsx`)**: One square, always-dark glass bar with neutral corner brackets and no wordmark: `01 HOME`, `02 ICON`, `03 DOC`, `04 BLOG`, a divider, then theme and GitHub buttons. The active page gets a muted fill and a 2px brand-green indicator on its bottom edge; on hover a neutral indicator grows in. By default the bar is centered at the top of the screen. **On home, on screens ≥1312px (82rem) wide and ≥680px tall** (the `dock:` custom variant), while the hero is on screen, the same bar is rotated 90° counter-clockwise about its top-left corner and parked 24px from the left edge, vertically centered (its measured width sets `--nav-w`), as a 48px rail that matches the old rail: text reads bottom to top, Blog at the top down to Home, then the theme and GitHub buttons at the bottom, with the indicator on the left edge. To get there the rail layout puts the icon group at the start of the bar and the indicator on its top edge; those parts fade out for 150ms while they switch, and the icons counter-rotate to stay upright. When the hero's bottom edge scrolls past the top of the screen the bar moves in two steps: it **swings** up into a horizontal bar at the top-left (450ms, `rotate` + `top`), then **slides** right to the top center (500ms, `left` + `translate`). Scrolling back plays it in reverse: slide back to the corner, then swing down. Reduced motion makes it instant. The rail ends 72px from the edge, so it needs that much side margin beside the 72rem content, which sets the 82rem threshold.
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

## 🖥️ 4. Single Card 2-Side Studio Stage Architecture (`InteractivePlayground.tsx`)

The interactive playground stage is unified inside a single glassmorphic card, divided into **2 distinct 6-column sides**:

```
+-----------------------------------------------------------------------------------+
| (o)(o)(o) @pphatdev/registry                                      v1.5.1 Playground |
+-----------------------------------------------------------------------------------+
|  SIDE 1: VECTOR ICON PREVIEW (6 Cols)   | SIDE 2: CONTROLS & CODE OUTPUT (6 Cols) |
|  +------------------------------------+ | +-------------------------------------+ |
|  | Vector Icon Preview        [64x64] | | | Controls & Code Output [Next|Nuxt|SVG]| |
|  +------------------------------------+ | +-------------------------------------+ |
|  | [Arrow] [Search] [Code] [Sparkles] | | | Size: [16|24|32|48|64] Rotate: [0°] | |
|  |                                    | | | Color: (●) (●) (●) (●) (●)          | |
|  | +--------------------------------+ | | +-------------------------------------+ |
|  | | [CAD|Checker]                  | | | | CODE INSPECTOR (VS Code Dark+)      | |
|  | |                                | | | | import React, { forwardRef } ...  | |
|  | |          [  ICON  ]            | | | | export const ArrowRightIcon = ...   | |
|  | |                                | | | +-------------------------------------+ |
|  | | [Size: 64px]      [Rotate: 0°] | | | | CLI TERMINAL INSTALLER              | |
|  | +--------------------------------+ | | | $ npx @pphatdev/registry add ... [>]| |
|  +------------------------------------+ | +-------------------------------------+ |
+-----------------------------------------------------------------------------------+
```

### A. Side 1: Vector Icon Preview (Left 6 Cols)
- **Section Header**: `Vector Icon Preview` with active stage size readout (`h-8`).
- **Vector Asset Selector**: Horizontal scrolling pill bar featuring live mini SVG icons (`Arrow`, `Search`, `Code`, `Sparkles`, `Cmd`, `Zap`, `Shield`, `Globe`).
- **Artboard Viewport Canvas**:
  - **Height**: Flexible viewport canvas (`min-h-[300px] flex-1`) stretching to match the height of Side 2.
  - **Floating Grid Switcher**: Top-left glassmorphic overlay to toggle between **CAD** grid (`radial-gradient`) and **Checker** pattern (`linear-gradient`), with **CAD** set as default.
  - **Center Graphic**: Primary vector preview badge displaying actual size pill (`64px Asset`).
  - **Status Overlay**: Floating status bar showing active `Size: 64px` and `Rotate: 0°`.

### B. Side 2: Controls & Code Output (Right 6 Cols)
- **Section Header**: `Controls & Code Output` featuring format switcher tabs (`Next.js`, `NuxtJS`, `SVG`) with matching `h-8` height.
- **Inline Controls Bar**:
  - **Size Selector**: Pill buttons (`16`, `24`, `32`, `48`, `64`).
  - **Rotation Dial**: Angle buttons (`0°`, `90°`, `180°`, `270°`).
  - **Color Theme**: Swatches (`currentColor`, `#10b981`, `#38bdf8`, `#f59e0b`, `#ec4899`, `#8b5cf6`).
- **VS Code Dark+ Code Inspector**:
  - Real-time code generation updated dynamically whenever any option changes (asset, format, size, rotation angle, or color theme).
  - Uses exact VS Code Dark+ syntax highlighting (`#ce9178` strings, `#c586c0` keywords, `#569cd6` tags, `#9cdcfe` attributes).
  - Includes 1-click **Copy Code** button with copied state feedback.
- **Terminal CLI Installer Box**:
  - Displays ready-to-run installation prompt (`$ npx @pphatdev/registry add arrow-right --type nextjs`).
  - Includes 1-click **Copy Command** trigger.

---

## ⚡ 5. Real-Time Dynamic Code Generation

`icons.pphat.me` generates live code output matching the active state:

1. **PascalCase Naming**: Converts hyphenated icon identifiers (`arrow-right`) to component names (`ArrowRightIcon`).
2. **Inner Vector Path Injection**: Injects exact `<path>`, `<circle>`, or `<polygon>` SVG elements per selected icon.
3. **Dynamic Attributes**: Automatically updates `width`, `height`, `color`, `strokeWidth`, and transform rotation attributes (`style={{ transform: 'rotate(90deg)' }}`).

---

## 🌐 6. Footer Architecture (Khmer-DateTime Style)

The application footer (`Footer.tsx`) follows the clean, modern layout inspired by `khmer-datetime.pphat.me`:

- **Ambient Background Glow**: Radial emerald lighting blur (`bg-primary/10 blur-[100px]`).
- **Top Gradient Beam**: Center-aligned horizontal beam divider line (`via-border`).
- **Glassmorphic Badge Pill**:
  - **Created by / PPhat**: Features the GitHub profile avatar (`https://github.com/pphatdev.png`) with smooth grayscale-to-color transition and title `Senior Front End Developer`.
