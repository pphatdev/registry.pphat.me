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
- **Navbar (`Header.tsx`)**: One square glass bar (`bg-card/95`, blurred) with neutral corner brackets and no wordmark. It follows the light/dark theme, except as the home hero's left rail, where it takes the `dark` class to match the always-dark hero (the colors cross-fade over 300ms). Contents: `01 HOME`, `02 ICON`, `03 DOC`, `04 BLOG`, a divider, then theme, GitHub and npm (`@pphatdev/registry`, in npm red `#CB3837`) buttons. The active page gets a muted fill and a 2px brand-green indicator on its bottom edge; on hover a neutral indicator grows in. By default the bar is centered at the top of the screen. **On /icons, /docs and /blog it stays docked on the left rail the whole way down. On home, on screens ≥1312px (82rem) wide and ≥680px tall** (the `dock:` custom variant), while the hero is on screen, the same bar is rotated 90° counter-clockwise about its top-left corner and parked 24px from the left edge, vertically centered (its measured width sets `--nav-w`), as a 48px rail that matches the old rail: text reads bottom to top, Blog at the top down to Home, then the theme, GitHub and npm buttons at the bottom, with the indicator on the left edge. To get there the rail layout puts the icon group at the start of the bar and the indicator on its top edge; those parts fade out for 150ms while they switch, and the icons counter-rotate to stay upright. When the hero's bottom edge scrolls past the top of the screen the bar moves in two steps: it **swings** up into a horizontal bar at the top-left (450ms, `rotate` + `top`), then **slides** right to the top center (500ms, `left` + `translate`). Scrolling back plays it in reverse: slide back to the corner, then swing down. **While the Playground, the FAQ handbook or the footer spans the middle of the screen** (`RIGHT_RAIL_SECTIONS`, so from the Playground to the bottom of the page), the bar goes to a matching rail on the right edge: it slides to the top-right corner, then swings down (pivoting on the bar's bottom-right corner). The bar itself stays at -90°, like the left rail, with the theme, GitHub and npm buttons at the bottom. **Only the menu links** are flipped 180°, with no animation of their own: they switch instantly halfway through the swing, while the bar is diagonal, so on the right rail they read top to bottom: Home at the top down to Blog, with the indicator on the right (outer) edge. The icons stay upright through every step. Leaving those sections reverses it (moving between those sections keeps the rail in place): the bar swings up (the links flip back mid-swing) and slides to the center. **Crisp text**: rotated text blurs when it lands on a half pixel, so every bar and rail position is rounded with CSS `round(…, 1px)` and the bar's width is kept even (`min-width` set to the measured width rounded up to an even number). **First load**: the bar slides in 160px from the left and fades in (0.8s, 0.15s delay; `nav-enter`). The animation runs on a full-screen wrapper, so it moves in screen space whether the bar starts as the rail or the top bar; reduced motion skips it. **Moves are queued**, so the bar stays smooth while the page scrolls toward a section (fast scrolling, or a smooth jump to an `id` like `#playground`): a new position must hold briefly (140ms × `k`) before the bar reacts, a move never starts while the previous one is still running, and left ⇄ right always goes through the top bar. **Move speed follows scroll speed**: as each move starts, the recent scroll speed `v` (px/ms, smoothed, 0 after 250ms of stillness) sets a duration multiplier `k = clamp(1.3 / (1 + 0.35·v), 0.35, 1.3)`. Every slide, swing and delay, and the settle wait, is multiplied by `k`. A page that has stopped gets a relaxed move (about 1.2s), a normal wheel scroll about the base speed (about 0.9s), and a fast fling or section jump the quickest (about 0.3s). In-page jumps scroll smoothly (`scroll-smooth`, instant under reduced motion) and stop 80px below the top (`scroll-pt-20`) so the section heading clears the bar. Reduced motion makes it instant. The rail ends 72px from the edge, so it needs that much side margin beside the 72rem content, which sets the 82rem threshold.
- **Dark-only hero**: `HeroSection` carries the `dark` class, which scopes the dark theme tokens to the hero. It looks the same whether the site is in light or dark mode. `TechField` reads its colors from its own canvas, not from `<html>`, so the scoped tokens apply to it.
- **Hero color rule**: Brand green (`--primary`) is limited to the registry logo mark, the navbar and status lights. Every payload type (icons, components, skills) uses the same sky accent `#38bdf8` for the active repo, its path, packet and file. Everything else (brackets, borders, prompts, editor chrome, backdrop) is neutral.
- **Blueprint HUD backdrop (`TechField.tsx`)**: The hero background is a neutral canvas (`--muted-foreground`/`--border`, no brand green). It draws a blueprint grid with major lines every 4 cells, `+` marks where they cross (no in-between dots), drawn at 30% strength. Marks within 150px of the pointer brighten (they do not move or grow), and dashed crosshair lines with an `X 0000 · Y 0000` readout follow the cursor. Short signal streaks run along the major grid lines, cells on those lines briefly flash, and numbered rulers run down both side edges and along the top edge. It runs at about 30fps only while on screen and while the tab is visible, re-tints when the theme changes, and stays static under reduced motion.
- **Floating tech glyphs (`FloatingGlyphs.tsx`)**: ten faint outline icons (`cpu`, `tty`, `git`, `db`, `json`, `pkg`, `srv`, `stack`, `net`, `tsx`) sit around the hero's edges, clear of the diagram. Each is in a small corner-ticked frame with a tiny mono label, in `--muted-foreground` at 25–30%. Each bobs 10px and tilts a few degrees on its own 10–15s cycle (`glyph-drift`). **On scroll** they move with parallax: bigger icons read as nearer and rise faster (0.15–0.5px per scrolled px). Each drifts outward toward its own side and turns slightly, and the field fades as the hero scrolls away. One `--sy` CSS variable is updated per frame (no React re-renders), capped just past the hero. They stay still under reduced motion and are hidden below `md`.
- **Visual-only hero**: no visible title block. A screen-reader-only `<h1>` (`@pphatdev/registry Documentation`) and description stay in place for SEO and accessibility.
- **Registry Flow Visual (`RegistryFlow.tsx`)**: The hero's main visual, a hub concept with soft, rounded shapes (it deliberately breaks from the square `rounded-none` style used elsewhere). Three GitHub repos (`icons`, `components`, `skills`) feed into a glowing circular **registry hub** along curved SVG paths. A gradient stream then carries files into a window labelled **~/my-app**, where each file lands in the tree and its code appears as a preview. A command card under the hub shows `❯ pphat add …` with step pills (fetch → transform → write). The visual runs in **batches** of three items, one per repo row (batch 1: `react.svg`, `button`, `security-audit`; batch 2: `github.svg` → Nuxt, `card`, a `your-org/skills` `release-notes` skill). Each item goes through five phases. Rows light up in turn (01 → 02 → 03), and finished rows keep their highlight. After row 3 the rows slide up and fade one after another (650ms, staggered), then the next batch's rows rise 28px in from below (`row-rise`, staggered; the shift wrapper snaps back without a transition, so they never drop in from above), and the my-app explorer and access log start fresh. Each row's second line names its item, so a new batch reads as new items. Labelled packets ride the paths using SMIL `animateMotion`, started with `beginElement()`. Small background particles flow all the time and the orbit rings rotate. On desktop it sits on a fixed-aspect stage (1000×470); on mobile it stacks vertically. It pauses offscreen and respects `prefers-reduced-motion`.
- **Terminal Stream Showcase (`TerminalShowcase.tsx`)**: Moved to its own section directly below the hero. Real-time simulated terminal output window featuring reactive `useEffect` session replay on package manager changes, play/pause controls, and an inline borderless live stream status dot indicator.

### B. Icons Page Hero (`Hero.tsx`)
The nav stays docked on the left rail for the whole /icons page (never the top bar or the right rail); The hero fills the screen from `md` up, with its content centered vertically. On dock screens it also runs up under the bar (`dock:-mt-24 dock:min-h-svh`). Same tech style as the home page: square, hairline borders, mono labels, side rulers plus a bottom ruler (`SideRulers`, `edges="bottom"`), no background grid, and no glows. The home hero's floating tech glyphs (`FloatingGlyphs`, same drift and scroll parallax) float in the backdrop too, minus `srv` and `stack`, which would sit on the chip. On screens ≥100rem the home hero's **registry chip** (`ChipBackdrop.tsx`: chip, pins, die grid, logo, slow scan line, dashed orbit rings, sky satellites, `SVG → TSX` tag) sits in the right gutter, centered between the container and the edge, and on load slides in from the right edge while growing from 40% to full size (`chip-enter`, 1.4s) or gradient text.
- **Spec sheet (left)**: `// icon studio · v1.5.1` label, h1 "Customizable icons library", and a one-line intro. A bracketed readout strip shows `icons` (live count from the registry's `brands.json`), `formats 3`, `sizes any` and `license MIT`. A dark command block has an `install` strip with an npm / pnpm / bun switch and `$ npx|pnpm dlx|bunx pphat add icon <name>` with a copy button. A "browse the library ↓" link goes to `#explore`.
- **Specimen (right)**: a bracketed 4×4 hairline grid of 16 real registry icons: `kfemeetup` pinned first, the rest picked evenly across the list and loaded from their SVG files. An inspector focus (brackets, slight zoom) steps to the next cell every 1.6s, pauses on hover, and moves when you click a cell. A `NN / 16` counter sits in the header. A dark footer shows `inspect <name>` and the matching `pphat add icon <name>` with a copy button.

---

## 💎 3. Browse Library (`ClientIconGrid.tsx`, `#explore`)

Same tech style as the home sections: side rulers plus a top ruler (`SideRulers`, `edges="top"`), square hairlines, mono labels, and no glows or floating cards. Search, category, size, stroke and color still sync to the URL (`q`, `filter`, `size`, `stroke`, `color`). Picking an icon still opens `CopyDrawer`.

- **Header**: `// library` label, h2 "Browse the library", a one-line intro, and a bracketed readout strip (`total`, `brands`, `regular`).
- **Workbench**: one bracketed hairline frame, full width like the home playground (`px-4 sm:px-6 dock:px-24`; the header stays in the `max-w-6xl` container).
  - **Toolbar** (sticky at `top-20` under the top bar; at `top-0` on dock screens, where the nav is a left rail; on a blurred background): a `$ find` prompt input with `clear` and a live `N matches` count, plus segmented category tabs (All / Brands / Regular with counts). The active tab is inverted (`bg-foreground text-background`).
  - **Controls (left, sticky on `lg` at `top-32`, or `top-12` on dock screens, under the toolbar)**: a `controls` header with `reset`. **size** (16–96 slider, presets 24/32/48/64), **stroke** (0.5–3 slider, presets 1–3; hidden for Brands) and **color** (swatch plus hex field, 8 hairline preset swatches). Presets are hairline segmented buttons.
  - **Grid**: hairline cells (`gap-px bg-border`, 2–8 columns: 5 at `xl`, 6 at `2xl`, 8 from 112rem). Each cell shows a `001` index, the icon at the chosen size and color, and its name over a dashed rule. On hover the cell gets corner brackets, shows the px size and `get →`, and the icon scales up slightly.
  - **Status strip**: `showing N / M`, a hairline progress bar, and `load more ↓` (or `end`). It doubles as the infinite-scroll trigger (24 more icons at a time).

### Icon popup (`CopyDrawer.tsx`)
A bottom sheet that opens when you pick an icon. It still closes with a drag down, the backdrop or `Esc`, and locks page scroll. Inside the `max-w-6xl` column sits one bracketed hairline frame:
- **Header**: `// inspect`, the icon name, `{size}px · stroke {w}`, a `downloads` readout (top-100 icons only), and an `esc ×` close cell.
- **Stage (left, always dark)**: a toolbar with `canvas` dots / grid / solid and zoom `1.0× 1.5× 2.0×` as inverted segmented cells. The canvas has center crosshair keylines and a dashed artboard with corner brackets and a `48 × 48` label. A spec strip shows the color swatch and hex, stroke, viewBox and zoom.
- **Output (right)**: SVG / Next.js / Nuxt format tabs, then numbered steps `01 install` (dark `$ npx pphat add icon <name> -f <format>` with copy), `02 source` and `03 usage`. Steps 02 and 03 are dark code panes with a filename, a language tag, `save` and copy. The footer holds the file name and an inverted `download .svg|.tsx|.vue` button, plus `close` on mobile.
- The CLI now reads `pphat add icon … -f svg|nextjs|nuxtjs` (it was `pphatdev add-icon`). There are no traffic-light dots, glows or rounded pills.

### Icon SEO and detail pages
- **`/icons/[name]`** (`src/app/icons/[name]/page.tsx`): one static page per registry icon (`generateStaticParams`, `dynamicParams = false`), built from `src/lib/icons.ts` (cached index and SVG fetches; the display title comes from the SVG's `<title>`).
  - **Metadata:** a `"{Title} icon: SVG, React & Vue"` title, a description naming the install command, keywords, a canonical URL, and Open Graph and Twitter tags.
  - **Structured data:** JSON-LD `BreadcrumbList` and `ImageObject` (MIT license, creator, a trademark note for brands).
  - **Layout:** a breadcrumb; a dark stage with the icon on an artboard, real 16–64px sizes (icons dead centre, px label pinned to the bottom), then a **surfaces** row: the 32px icon on `#FAFAFA` light, `#D4D4D8` gray, `#3F3F46` slate and the icon's own **brand color** (or `#037D5A` registry green when unknown). It is laid out as palette cards under a `surfaces / fitted ink · min 3:1` header (2×2 on mobile). Each card has a swatch with the 44px icon and its name, then a dark caption with the hex, an ink chip (`brand`/`mono`) and the contrast ratio, green ✓ when it passes. **Fit color:** brand colors come from the Simple Icons dataset (`simple-icons@16`, CC0; slug aliases for html, nextjs, nodejs and others), so every icon except `csharp` and `kfemeetup` has one. `fitInk()` uses the brand color wherever it clears WCAG 3:1 against the background, and otherwise falls back to near-black or near-white, whichever contrasts more. The stage preview, size row and OG image use the same rule on the dark stage, and the spec sheet shows a `color` readout with a swatch. Brand-green accents on the stage: `//` and viewBox values, faint green keylines, a green dashed artboard with green brackets and a `128 × 128` label; a spec sheet (name, set, format, license); `01 install` commands for each format (copyable); a `download .svg` button and a "customize in studio" link; `02 source` (raw SVG) and `03 usage` (Next.js, Nuxt, HTML) code blocks; and "More icons", 12 alphabetical neighbours as links.
  - **Rendering:** icons render as `<img>` data URIs, so the server never injects SVG markup and the alt text is indexable.
- **Share images**: `opengraph-image.tsx` per icon, a dark 1200×630 card with the icon on a bracketed artboard, its title, the set and the `npx pphat add icon` command. `public/_headers` serves the extensionless files as `image/png`.
- **`/icons`**: `generateMetadata` with the live icon count, a canonical URL and keywords. JSON-LD `CollectionPage`, `ItemList` (every icon page) and `BreadcrumbList`. A server-rendered **A–Z index** section (`IconIndex.tsx`, `#index`) with letter jump links lists every icon as a plain link, because the interactive grid renders on the client.
- **Sitemap** lists every `/icons/[name]`. The icon popup header has a `page ↗` link to the icon's page. The nav stays docked left on all `/icons/*` pages.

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
- **Side rulers (`SideRulers.tsx`)**: the same numbered rulers as the hero backdrop run down both side edges: a tick every 24px, and every 96px a longer tick with a 4-digit pixel label (`0096`, `0192`, …), all in `--muted-foreground` at 30%. Labels hide below `md`. The component is reusable in any `relative` section; with `edges="ends"` it runs along the top and bottom edges instead (measuring left to right), as on the Features (`// capabilities`, `id="capabilities"`) section.
- **Left, sticky on desktop (`lg:top-24`)**: a `// handbook` label, the h2 "The registry handbook", and a short intro. Below it, a bracketed **contents** panel lists each entry as `01 Install ······ setup` (number, short title, dotted leader, category tag), with an `NN / NN open` counter. Clicking an entry opens it and scrolls to it. The panel's footer reads `rev v1.5.1` (from the package), `license MIT` and `entries 05`. Under it, an `appendix · full FAQ →` link goes to `/faq`.
- **Right**: one bracketed list of numbered entries. Each row shows `NN`, the question, its category tag, and a square `+` / `−` toggle. An open entry gets a muted fill and a left bar. Its answer shows inline code chips and a dark **reference block** (`ref NN`) with either shell commands (`$ …`), HTTP sources (`GET …`), or a small spec table (flags → file types → targets; license/account/API key). Entries open and close with a grid-rows height transition; all are open by default.

## 📗 5c. Docs as a Technical Manual (`/docs`, `DocsSidebar.tsx`, `docs/[[...slug]]/page.tsx`)

The nav stays docked on the left rail on all `/docs/*` pages (like `/icons`). On dock screens the page starts under where the top bar was (`dock:-mt-24`), and the sticky columns pin at `top-8`. Three columns across the **full width** (`px-4 sm:px-6 dock:px-24`, like the home playground), with side rulers (`SideRulers`). The old ambient glows, traffic-light dots and rounded pills are gone.
- **Landing hero (`DocsHero.tsx`, `/docs` only)**: sits above the article.
  - **Spec sheet:** a `// manual · v1.5.1` label, the page's only h1 "Documentation" (the MDX `# Introduction` drops to an h2 there), and a one-line intro.
  - **Readouts:** a bracketed strip with `sections`, `pages`, `read` (total minutes across all pages) and `version`.
  - **Quickstart:** a dark box (`InstallSwitch.tsx`) with an npm / pnpm / bun switch over a copyable `pphat init`.
  - **Links:** `start with installation →` and `cli reference →`.
- **Gutter ruler**: from `md` up, a single ruler (`SideRulers edges="left"`) runs down the gap between the contents and the article.
- **Contents (left, sticky, `w-60`)**: a `$ find docs… ⌘K` trigger for the command palette, then one bracketed hairline panel. Sections are numbered `01`–`04` with dashed rules, and entries are numbered `01.1`, `01.2`… The current page is bold on `bg-muted/50`, with a green edge bar and a green index. Below `md` the panel folds into a `contents · {page} +/−` toggle.
- **Article (center, fills the space between the rails, capped at `max-w-5xl` and centered)**:
  - **Header:** a dashed header strip with a breadcrumb (`docs / icons / usage`), `N min read`, `rev YYYY-MM-DD` and `edit ↗` (GitHub source of the .mdx). Then the `// 02.1 · Icons` label and a large h1.
  - **Headings:** h2s are auto-numbered (`01`, `02`… via a CSS counter), sit on a hairline rule, and get anchor ids with a hover `#` link. h3s are anchored too.
  - **Text styles:** links are underlined in brand green. Blockquotes are `note` callouts with a green left edge. Bullet lists use short dashes, and ordered lists use mono `01` counters.
  - **Code and tables:** inline code has square hairline chips. Tables have hairline cells and a mono uppercase header.
  - **Commands and code blocks:** `CopyCode` is a full-width dark `$ command` line with a copy cell. Code fences (`DocsPre`) are dark blocks with a language label and a `copy` cell.
  - **Footer:** a bracketed two-cell `← previous / next →` pager.
- **On this page (right, `xl` only, sticky, `w-60`)**: `DocsToc` lists the article's h2 and h3. The one you're reading gets a green edge bar. It shows a read-progress percent and bar, and ends with a `back to top ↑` link.

## 🧩 5e. Skills Registry (`/skills`, `src/lib/skills.ts`, `src/components/skills/*`)

The nav stays docked on the left rail on `/skills` (nav order: Home, Icon, Skill, Doc, Blog). Same tech style as `/icons`: square, hairline borders, mono labels, side rulers, no glows. **Data** is read at build time from `pphatdev/skills`: the repo tree (GitHub API; `GITHUB_TOKEN` is used when set) and every `.agents/skills/*/SKILL.md` (raw), the same folder the CLI discovers. Each skill's `name`, `description` and `user-invocable` come from its frontmatter. Its category comes from the body's `Category:` line (design / development / testing / documentation / rules; none → `general`), along with the role after the dash, and its file list comes from the tree. If GitHub can't be reached the page still builds, with an empty-state catalog. `SKILL_AGENTS` mirrors the CLI's `SUPPORTED_AGENTS` and must be kept in step by hand.
- **Hero (`SkillsHero`), a technical drawing**: screen-tall from `md` (`dock:-mt-24`). No floating glyphs and no side rulers: the backdrop is the home hero's blueprint `TechField` (grid, cursor crosshair readout, edge rulers), theme-aware here, fading out toward the bottom. **Drawing title strip** (dashed, blurred) across the top: `dwg skl-001 · title skill registry · rev v1.5.1 · sheet 01 / 01 · scale 1 : 1`, and a green `live` / `hold` status square on the right. **Spec sheet (left):** `// skill registry · spec`, the h1 "Skills for your coding agent", the intro, and a 2×2 **title block** of readouts. Each cell is lettered A–D with a note: `skills` in .agents/skills, `agents` install targets, `categories`, `files`. Then a dark install box with an npm / pnpm / bun switch over `pphat add skill pphatdev/skills`, then `browse the catalog ↓` and `how skills work →`.
  - **Fig. 1, the install schematic (right):** a bracketed figure with a `fig. 1 / install schematic` caption and stage counters `01 detect · 02 fetch · 03 write · 04 lock`; the active stage is bold. Inside is one SVG (viewBox 600×280) with neutral blocks, corner ticks and dashed wires. **01 · SOURCE**: `pphatdev/skills`, six real skills as numbered rows (the ones with the most files first; click one to pick it), and `+N more · .agents/skills/`. **02 · CLI**: `pphat add skill` with a 2×2 grid of stage cells; the active one is inverted. It has in and out ports, and a dashed **skills-lock.json** box hangs below it. **03 · TARGETS**: `claude`, `cursor` and `copilot` boxes with `-a <id>` and their folder, plus a dashed `+16 more` box. Dimension lines measure `N skills` under the source and `19 targets` over the targets. **Motion:** one stage per 900ms tick, four ticks per skill, then the next skill. On each stage the matching wires light up in the sky accent `#38bdf8`, draw in (`flow-draw`) and run a square packet along the path (CSS `offset-path`, `wire-run` keyframe). Fetch lights the active row's wire. Write lights every target wire and adds `<skill>/` to the target folders. Lock lights the lockfile. Detect lights the drawn targets. The active row gets a sky left bar, sky text and a circled **A** callout. Hovering the figure holds it. Reduced motion parks it on `write`, with no packets.
  - **Detail A** (dark, inside the figure): a circled-A header with the skill name and file count, the folder tree (`├──` lines, SKILL.md first, then folders) beside the SKILL.md frontmatter folded like YAML, and a `$ … --skill <name>` line with copy.
- **Catalog (`SkillCatalog`, `#catalog`)**: a header (`// catalog`, "Browse the skills", readouts `total` / `invocable` / `selected`), then a full-width bracketed workbench. The **toolbar** (sticky at `top-20`, or `top-0` on dock screens) has a `$ find` input (it matches the name, description and role), a `N matches` count, and a scrolling row of category tabs with counts; the active tab is inverted. The **grid** is hairline cells, 1 → 2 → 3 → 4 columns. Each card is a checkbox: a `001` index, category tag, a `/name` tag when invocable, a square tick, the mono name, the role, a three-line description, and a dashed footer with the file count and `source ↗`. A selected card gets a muted fill and a left bar.
- **Command builder** (dark, sticky to the bottom of the workbench): `builder`, a selection count (`interactive` when none), `-a` agent toggles (claude, cursor, copilot, codex, gemini, windsurf, cline, opencode; `auto-detect` when none), and an npm / pnpm / bun switch. It builds `pphat add skill pphatdev/skills [--skill a b] [-a x y] [-y]`, keeping the skills in catalog order; `-y` is added only when both skills and agents are set. It has `reset` and copy buttons.
- **Targets (`SkillTargets`, `#targets`)**: `// targets`, "Installs where your agent looks", a four-step bracketed pipeline (`[01] detect → [02] fetch → [03] write → [04] lock`), and a hairline table of all 19 agents with `-a <id>` and the project folder (`.claude/skills/`…). It ends with links to the CLI reference, the lockfile doc and the repo.
- **SEO**: metadata with the live skill count, a canonical URL, and JSON-LD `CollectionPage`, `ItemList` (each skill links to its GitHub folder) and `BreadcrumbList`. `/skills` is in the sitemap, the footer `site` column and the ⌘K palette (`/skills#catalog`).

## 📰 5d. Blog as a Release Log (`/blog`, `BlogLog.tsx`, `BlogHeader.tsx`)

The nav stays docked on the left rail on `/blog/*`. The layout is `max-w-6xl` with side rulers, and the old glows and pill badges are gone.
- **Header (`BlogHeader`)**: an optional breadcrumb, a `// log` label, a big h1, the intro, and a bracketed readout strip on the index (`entries`, `releases`, `current v1.5.1`, `updated`).
- **Category tabs (`BlogTabs`)**: one bracketed hairline bar with All / Release notes / … and their counts. The active tab is inverted, and an `rss` cell sits at the end.
- **Featured (`FeaturedPost`)**: the newest post as a bracketed lead entry. A date column (`latest`, ISO date, `// category`, version chip) sits beside a large title, the excerpt, `#tags` and a green-ruled `read →`.
- **Log (`PostLog`)**: the remaining posts as a git-log timeline under an `earlier ── N entries` rule. Each entry has a right-aligned ISO date and `#002`-style index, a vertical spine with square nodes (green on hover), then category + version chip, the title (green underline on hover), a two-line excerpt and tags. Category pages use the same log.
- **Post page**: a ruler (`SideRulers edges="left"`) runs down the article's left edge from `md`. Posts use the same article system as the docs (`src/components/mdx/components.tsx`, shared via `makeComponents(idMaker())`), so posts get numbered, anchored h2s, dark code blocks, note callouts and hairline tables.
  - **Header:** a dashed strip (`blog / release / v1-5-1 · date`), then `// Release notes` with a version chip, the h1 and the excerpt as the lead.
  - **Meta:** a bracketed meta strip (`published`, `read`, `author`, `filed`) and `#tags`.
  - **End of article:** a dashed `// follow releases · rss feed ↗ · read the docs →` line, then a bracketed `← newer / older →` pager with dates.
  - **Right rail (`xl`):** a `share` panel with the URL and a copy button, then the `on this page` contents with read progress (`DocsToc`).
- Removed: `BlogCard`, `CategoryFilter`, `MdxContent` (replaced by the above).

## 🌐 6. Footer (`Footer.tsx`)

A site-wide footer in the home page's tech style: square, hairline borders, mono uppercase labels, almost no brand green (one status square).
- **Closing command**: an `// eof` label, "Start with one command." and a dark `$ npx pphat init` field with a copy button (shows `OK` for 2s). On the right: a solid "Read the docs →" button and an outlined GitHub button.
- **Link grid**: a bracketed hairline grid (`gap-px bg-border`) of three cells, each with a numbered dashed header:
  - `[01] site`: Icons, Docs, Blog, FAQ (internal arrows).
  - `[02] source`: npm package, Registry CLI, Icons and Components repos (diagonal external arrows; repo slugs shown on `xl`).
  - `[03] created by`: the author card (avatar with corner brackets, grayscale until hover; **PPhat**, "Senior Front End Developer", `pphat.me ↗`), linking to pphat.me with `rel="author"`. The screen-reader-only full name is kept.
- **Status strip**: `■ @pphatdev/registry · rev v1.5.1 · license MIT`, and `© <year> PPhat` on the right. The version comes from the package.
- **Wordmark**: a large solid `PPHAT.ME` (mono, filled with `--muted`, clamp 4–18rem) along the bottom edge, partly cropped.
- **Back to top (`ScrollToTop.tsx`)**: fixed at the bottom-right, the same 48px width and always-dark glass as the nav rail, with corner brackets. It holds an arrow (lifts on hover), a divider, and a mono readout of the scroll position (`037` over `TOP`). A 2px bar on its left edge fills with brand green as you scroll. It fades and rises in after 400px of scroll.

