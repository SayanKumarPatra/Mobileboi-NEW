---
name: "MobileBook — Bengali Digital Library"
description: "A minimalist, editorial Bengali ebook library design system built on crisp paper-light surfaces, deep forest green accents, subtle borders, and legible Bengali typography."
---

## Overview

MobileBook is a free, mobile-first Bengali digital ebook library designed to feel like a calm, curated reading room rather than an e-commerce store or a cluttered dashboard. Every surface prioritizes book covers, readable Bengali typography, and effortless discovery.

- **Brand Personality:** Calm, scholarly, accessible, and trustworthy.
- **Target Audience:** Bengali readers on mobile phones and desktops seeking free, distraction-free reading and PDF downloads, plus library administrators managing the catalog.
- **Design Style:** Minimalist Editorial with Bordered UI, subtle elevation, interruptible motion, and Von Restorff emphasis on the primary "বই পড়ুন" action.

## Colors

The palette pairs warm paper-like light surfaces (`#F8FAF6` and `#FFFFFF`) with a deep forest green primary (`#003623` / `#164E37`) and dark neutral ink (`#191C1A`) for comfortable long-form reading.

- **Primary:** Deep forest green reserved for key actions such as "বই পড়ুন", active navigation indicators, and focus rings.
- **Surface & Borders:** Pure white cards over soft off-white paper backgrounds, separated by subtle `1px` `outline-variant` borders (`#C0C9C1`).
- **Typography Ink:** High-contrast dark charcoal (`#191C1A`) for titles and body text, with muted slate-green (`#404943`) for author names and metadata.

```yaml
colors:
  light:
    primary: "#003623"
    on-primary: "#FFFFFF"
    primary-container: "#164E37"
    on-primary-container: "#87BEA1"
    secondary: "#4E6357"
    on-secondary: "#FFFFFF"
    secondary-container: "#CEE5D6"
    on-secondary-container: "#53675B"
    tertiary: "#501F20"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#6B3535"
    on-tertiary-container: "#E99F9E"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8FAF6"
    on-background: "#191C1A"
    surface: "#F8FAF6"
    surface-dim: "#D9DBD7"
    surface-bright: "#F8FAF6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F4F0"
    surface-container: "#EDEEEA"
    surface-container-high: "#E7E9E5"
    surface-container-highest: "#E1E3DF"
    on-surface: "#191C1A"
    surface-variant: "#DCE5DD"
    on-surface-variant: "#404943"
    outline: "#707973"
    outline-variant: "#C0C9C1"
    inverse-surface: "#2E312F"
    inverse-on-surface: "#F0F1ED"
    inverse-primary: "#9BD3B4"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#9BD3B4"
    on-primary: "#003824"
    primary-container: "#164E37"
    on-primary-container: "#87BEA1"
    secondary: "#B5CCBD"
    on-secondary: "#21342A"
    secondary-container: "#394D42"
    on-secondary-container: "#A7BEAF"
    tertiary: "#FFB3B1"
    on-tertiary: "#522122"
    tertiary-container: "#6B3535"
    on-tertiary-container: "#E99F9E"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111412"
    on-background: "#E1E3DF"
    surface: "#111412"
    surface-dim: "#111412"
    surface-bright: "#373A37"
    surface-container-lowest: "#0C0F0D"
    surface-container-low: "#191C1A"
    surface-container: "#1D201E"
    surface-container-high: "#282B28"
    surface-container-highest: "#323533"
    on-surface: "#E1E3DF"
    surface-variant: "#404943"
    on-surface-variant: "#C0C9C1"
    outline: "#8A938C"
    outline-variant: "#404943"
    inverse-surface: "#E1E3DF"
    inverse-on-surface: "#2E312F"
    inverse-primary: "#336850"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

The production application bundles **SolaimanLipi** via `@font-face` for authentic Bengali editorial rendering, paired with **Hind Siliguri** (Google Fonts) as the web-font fallback and design-system preview family, and **Red Hat Mono** for page numbers, book slugs, and technical metadata.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Hind Siliguri"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Hind Siliguri"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Hind Siliguri"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Hind Siliguri"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Hind Siliguri"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Hind Siliguri"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Hind Siliguri"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Hind Siliguri"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Hind Siliguri"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a **Fluid Grid** on mobile (`390px`+) and a **Fixed-Max-Width Container** (`1200px`) on desktop, built on an `8px` spacing rhythm with `4px` half-steps for micro-adjustments.

- **Mobile (`< 640px`):** 2-column book grid with `16px` gutters and `16px` page margins; minimum `44px` touch targets on all controls.
- **Tablet (`640px - 1023px`):** 3-column book grid with `24px` gutters and `24px` page margins.
- **Desktop (`>= 1024px`):** 4-column book grid inside a `1200px` max-width container with `24px` gutters.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

MobileBook follows a **Bordered UI** strategy with subtle elevation:

- **Default Containers & Book Cards:** Crisp `1px` `outline-variant` border (`#C0C9C1`) on `surface-container-lowest` (`#FFFFFF`), with a whisper-soft ambient shadow (`0 2px 8px rgba(0, 54, 35, 0.04)`).
- **Hover & Focus Elevation:** Cards lift gently on desktop hover with a slightly deeper shadow (`0 8px 24px rgba(0, 54, 35, 0.08)`), while keyboard focus uses a high-contrast `2px` `primary` outline ring.
- **Von Restorff Emphasis:** Within any card or section, only the primary action ("বই পড়ুন") receives the solid `primary` fill (`#003623`); secondary actions use subtle outlined or ghost styles.

## Shapes

Consistent, calm rounded corners keep the interface approachable without feeling playful or toy-like.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is **interruptible**, fast, and strictly respects `prefers-reduced-motion`:

- **Interruptible Motion:** Every transition on tabs, drawers, and buttons can be overridden immediately by a new user click or tap without blocking navigation.
- **Liquid Tabs:** Navigation and sorting tabs use a smooth `180ms` sliding indicator on desktop, remaining instantly responsive.
- **Tilt Cards:** Desktop book cards apply a subtle, restrained 3D tilt (`<= 3deg`) on pointer hover; tilt is completely disabled on mobile/touch viewports and when `prefers-reduced-motion: reduce` is active.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  tab-slide:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

All public and admin UI copy is written in clear, natural **Bengali**, using English technical terms only when standard (e.g., PDF, URL, Admin).

- **Tone:** Warm, respectful, concise, and editorial. Avoid promotional hype or e-commerce language ("কিনুন", "অফার").
- **Action Labels:** Use clear verb phrases naming the outcome: "বই পড়ুন", "PDF ডাউনলোড করুন", "সকল বই দেখুন", "নতুন বই যোগ করুন".
- **Empty, Loading & Error States:** Always pair a calm Bengali explanation with a clear next action (e.g., "কোনো বই পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।" or "PDF লোড করা যায়নি। আবার চেষ্টা করুন।").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
