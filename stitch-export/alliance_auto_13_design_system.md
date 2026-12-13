---
name: "ALLIANCE AUTO 13"
description: "Digital showroom design system for ALLIANCE AUTO 13 — deep navy authority, electric blue action, silver precision, and photographic editorial restraint."
---

## Overview

ALLIANCE AUTO 13 is a single-dealer **Digital Showroom** for Algerian buyers who discover vehicles on TikTok and Instagram and convert on WhatsApp. The visual language comes directly from the official ALLIANCE AUTO 13 badge: a deep navy field (`navy-950` / `navy-900`), an electric blue inner ring and "13" (`blue-600` / `blue-500`), a metallic silver outer ring (`silver-300`), and forward-slanted white italic lettering.

- **Public Website:** High-contrast automotive editorial aesthetic. Generous whitespace on light surfaces (`white`, `graphite-100`) paired with authoritative `navy-950` / `navy-900` hero, header, and footer bands. Photography carries the emotion; blue is the sole primary accent.
- **Private Admin Application:** Calmer, productivity-first interface built on `graphite-100` canvas, crisp `white` cards, `navy-900` typography, and semantic status colors (`success`, `warning`, `danger`) reserved strictly for vehicle and lead states.
- **Bilingual RTL:** French (`/`) is the default; Arabic (`/ar`) mirrors the entire layout via CSS logical properties and `dir="rtl"` using `IBM Plex Sans Arabic`.

### Do's and Don'ts
- **Do** use `blue-600` as the only primary accent color and `whatsapp` (`#25D366`) exclusively on WhatsApp action buttons.
- **Do** use navy-to-transparent gradients solely as photographic scrims.
- **Do** apply the signature 8° diagonal corner cut (`clip-path`) on hero images and featured cards, and oblique `-8deg` slant on display hero headlines in French.
- **Don't** use purple gradients, neon glow effects, unnecessary glassmorphism, or decorative gradients.
- **Don't** invent dealership contact details, addresses, or testimonials; represent unconfigured fields as neutral placeholders.
- **Don't** use `backdrop-blur` except on the sticky mobile header scrim if needed.

## Colors

The palette is anchored in deep showroom navy and electric blue, with cool graphite neutrals for high-legibility vehicle specifications and semantic hues reserved strictly for availability and lead status.

```yaml
colors:
  navy-950: "#070D1A"
  navy-900: "#0B1630"
  navy-800: "#12224A"
  blue-600: "#1F6FEB"
  blue-500: "#3A8DFF"
  blue-300: "#8CC2FF"
  silver-300: "#C9CED6"
  graphite-700: "#2B2F36"
  graphite-500: "#5B626E"
  graphite-100: "#ECEEF1"
  white: "#FFFFFF"
  success: "#1E9E62"
  warning: "#D98E04"
  danger: "#D64545"
  whatsapp: "#25D366"
  light:
    primary: "#1F6FEB"
    on-primary: "#FFFFFF"
    secondary: "#0B1630"
    on-secondary: "#FFFFFF"
    surface: "#FFFFFF"
    surface-container: "#ECEEF1"
    on-surface: "#0B1630"
    on-surface-variant: "#5B626E"
    outline: "#C9CED6"
  dark:
    primary: "#3A8DFF"
    on-primary: "#070D1A"
    secondary: "#12224A"
    on-secondary: "#FFFFFF"
    surface: "#070D1A"
    surface-container: "#0B1630"
    on-surface: "#FFFFFF"
    on-surface-variant: "#C9CED6"
    outline: "#12224A"
```

## Typography

French and Latin interfaces pair **Archivo** (ExtraBold italic `-8deg` for hero display, Bold/SemiBold for headings) with **Inter** for body copy, UI labels, and `tabular-nums` pricing and specifications. Arabic interfaces use **IBM Plex Sans Arabic** with `1.7` line-height and no uppercase or oblique styling.

```yaml
typography:
  display-lg:
    fontFamily: "Archivo"
    fontSize: 72px
    fontWeight: 800
    lineHeight: 72px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Archivo"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Archivo"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Archivo"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
  headline-sm-mobile:
    fontFamily: "Archivo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  price-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    fontFeature: "tnum"
  price-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    fontFeature: "tnum"
  body-lg:
    fontFamily: "Inter"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 1px
  arabic-display:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 42px
  arabic-heading:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 34px
  arabic-body:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 27px
```

## Layout & Spacing

A strict `4px` base unit drives all spacing (`4, 8, 12, 16, 24, 32, 48, 64, 96, 128`). Desktop layouts use a `1280px` max-width container with `48px` horizontal padding and a 12-column grid; tablet uses `32px` padding; mobile uses `20px` padding and a 4-column grid. Editorial sections offset headings by one column and separate major blocks by `96px` on desktop (`64px` on mobile).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  4xl: 96px
  5xl: 128px
```

## Elevation & Depth

Two elevation levels only: **soft** (`0 1px 2px rgba(7,13,26,0.06), 0 4px 16px rgba(7,13,26,0.06)`) for cards and sticky controls, and **lifted** (`0 12px 40px rgba(7,13,26,0.18)`) for overlapping quick-search panels, dialogs, and bottom sheets. Dark navy cards use a `1px` `silver-300` hairline at 30% opacity (`border-silver-300/30`), recalling the metallic outer ring of the logo.

## Shapes

Sharp, technical corner radii: `4px` for inputs and chips, `8px` for vehicle and KPI cards, `12px` for dialogs and bottom sheets, and `9999px` for pills. Hero imagery and featured cards carry a subtle 8° diagonal corner cut on the bottom inline-end corner via `clip-path`.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  full: 9999px
```

## Motion & Micro-interaction

Responsive, mechanical precision using `cubic-bezier(0.2, 0.8, 0.2, 1)`: `150ms` for taps (buttons darken 8% and scale `0.98`), `250ms` for sheets and dialogs, and `600ms` for scroll reveals (`16px` rise and fade). Vehicle card photos zoom `1.03` on desktop hover while crossfading to the second angle.

```yaml
motion:
  tap:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  sheet:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  reveal:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
```

## Voice & Content Strategy

Confident, precise, and never pushy. Short sentences with figures before adjectives (`"2021 · 48 000 km · Diesel · Manuelle"`), no superlatives, and Algerian "millions" price reading (`785 millions` for `7 850 000 DA`) directly beneath the DZD price.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
