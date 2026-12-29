---
version: alpha
name: HakoJam
description: A storybook museum garden for discovering what GitHub projects actually do. Tall covers on a white page by day and a black page by night, with a gilded frame when you step up to a picture.

colors:
  primary: "#1B2B3A"
  primary-hover: "#2F4457"
  on-primary: "#FFFFFF"
  secondary: "#E2B052"
  on-secondary: "#1B2B3A"
  tertiary: "#1D6A9E"
  tertiary-container: "#E3F0F8"
  neutral: "#FFFFFF"

  surface: "#FFFFFF"
  surface-input: "#FFFFFF"
  surface-hover: "#E6EAEE"
  surface-sunken: "#F2F4F6"
  on-surface: "#1B2B3A"
  on-surface-variant: "#42525F"
  on-surface-muted: "#5A6975"
  outline: "#E1E6EA"
  outline-strong: "#74838F"
  focus: "#1D6A9E"
  mat: "#FFFFFF"

  like: "#C4264A"
  save: "#8A5A00"
  success-container: "#E9F8EF"
  on-success-container: "#17803D"
  notice-container: "#FFF6E5"
  error: "#C62828"

  dark:
    primary: "#F5F5F5"
    primary-hover: "#FFFFFF"
    on-primary: "#111111"
    tertiary: "#8CCBF2"
    tertiary-container: "#12324A"
    neutral: "#000000"
    surface: "#121212"
    surface-input: "#0A0A0A"
    surface-hover: "#282B2E"
    surface-sunken: "#1B1D1F"
    on-surface: "#F5F5F5"
    on-surface-variant: "#CBD0D4"
    on-surface-muted: "#989FA5"
    outline: "#25282A"
    outline-strong: "#717A81"
    focus: "#8CCBF2"
    like: "#FF7590"
    save: "#E2B052"
    success-container: "#1D3527"
    on-success-container: "#8AD8A0"
    notice-container: "#33281A"
    error: "#FF8A80"

  museum:
    surface: "#FFFAF1"

  stage:
    surface: "#14222E"
    surface-raised: "#22384A"
    on-surface: "#E9F1F6"
    on-surface-muted: "#BBBBBB"
    link: "#8CCBF2"
    focus: "#E2B052"

  sky:
    afternoon: "#A8D6EE"
    dusk: "#E2A0B4"
    morning: "#C5E6EA"
    night: "#3C4A8C"
    on-day: "#1B2B3A"
    on-night: "#FFF8EA"

typography:
  headline-lg:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 17px
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: -0.01em
  wordmark:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 23px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.02em
  body-lg:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  card-pitch:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 14.5px
    fontWeight: 400
    lineHeight: 1.45
  body-md:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 14.5px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  label-lg:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.2
  label-md:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
  label-sm:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
    fontSize: 12.5px
    fontWeight: 600
    lineHeight: 1.2
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  sm:
    headline-display:
      fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
      fontSize: 33px
      fontWeight: 700
      lineHeight: 1.06
      letterSpacing: -0.02em
    card-title:
      fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
      fontSize: 16px
      fontWeight: 650
      lineHeight: 1.3
      letterSpacing: -0.01em
    card-pitch:
      fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
      fontSize: 14px
      fontWeight: 400
      lineHeight: 1.45
  lg:
    headline-display:
      fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Inter, Roboto, sans-serif"
      fontSize: 55px
      fontWeight: 700
      lineHeight: 1.06
      letterSpacing: -0.02em

rounded:
  none: 0px
  placard: 6px
  sm: 8px
  md: 10px
  lg: 14px
  xl: 18px
  cover: 18px
  sheet: 22px
  full: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  touch-target: 44px
  control-height: 40px
  feed-max: 1760px
  phone:
    columns: 2
    gutter: 10px
    row-gap: 18px
    margin: 10px
    garden-height: 510px
  tablet:
    columns: 4
    gutter: 18px
    row-gap: 24px
    margin: 24px
    garden-height: 400px
  laptop:
    columns: 5
    gutter: 24px
    row-gap: 28px
    margin: 32px
    garden-height: 512px
  desktop:
    columns: 6
    gutter: 24px
    row-gap: 28px
    margin: 32px
    garden-height: 680px

motion:
  press:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  frame-appear:
    duration: 200ms
    delay: 0ms
    timingFunction: ease
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-in
  placard-enter:
    duration: 550ms
    delay: 250ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  sky-change:
    duration: 900ms
    delay: 0ms
    timingFunction: ease

components:
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
  page-dark:
    backgroundColor: "{colors.dark.neutral}"
    textColor: "{colors.dark.on-surface}"
  top-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.wordmark}"
    height: 64px

  garden-afternoon:
    backgroundColor: "{colors.sky.afternoon}"
    textColor: "{colors.sky.on-day}"
    typography: "{typography.lg.headline-display}"
  garden-dusk:
    backgroundColor: "{colors.sky.dusk}"
    textColor: "{colors.sky.on-day}"
  garden-morning:
    backgroundColor: "{colors.sky.morning}"
    textColor: "{colors.sky.on-day}"
  garden-night:
    backgroundColor: "{colors.sky.night}"
    textColor: "{colors.sky.on-night}"

  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 16px
    height: "{spacing.control-height}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-primary-dark:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
  button-primary-dark-hover:
    backgroundColor: "{colors.dark.primary-hover}"
    textColor: "{colors.dark.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 16px
    height: "{spacing.control-height}"
  button-secondary-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.on-surface}"
  button-icon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.full}"
    size: "{spacing.touch-target}"

  search-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.full}"
    padding: 16px
    height: "{spacing.touch-target}"
  search-field-scrolled:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface}"
  search-placeholder:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface-muted}"

  tab:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.full}"
    padding: 18px
    height: "{spacing.control-height}"
  tab-dark:
    backgroundColor: "{colors.dark.neutral}"
    textColor: "{colors.dark.on-surface-muted}"
  tab-selected:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface}"
  tab-selected-dark:
    backgroundColor: "{colors.dark.surface-sunken}"
    textColor: "{colors.dark.on-surface}"
  tab-count:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"

  chip-filter:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 16px
    height: "{spacing.control-height}"
  chip-filter-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.on-surface}"
  chip-filter-selected:
    backgroundColor: "{colors.tertiary-container}"
    textColor: "{colors.tertiary}"
  chip-filter-dark:
    backgroundColor: "{colors.dark.surface-sunken}"
    textColor: "{colors.dark.on-surface-variant}"
  chip-filter-dark-hover:
    backgroundColor: "{colors.dark.surface-hover}"
    textColor: "{colors.dark.on-surface}"
  chip-filter-dark-selected:
    backgroundColor: "{colors.dark.tertiary-container}"
    textColor: "{colors.dark.tertiary}"
  topic-tag:
    backgroundColor: "{colors.tertiary-container}"
    textColor: "{colors.tertiary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 9px

  project-cover:
    backgroundColor: "{colors.mat}"
    rounded: "{rounded.cover}"
  project-cover-phone:
    rounded: "{rounded.lg}"
  project-cover-hover:
    backgroundColor: "{colors.secondary}"
    size: 3px
  project-title:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-md}"
  project-pitch:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.card-pitch}"
  project-pitch-dark:
    backgroundColor: "{colors.dark.neutral}"
    textColor: "{colors.dark.on-surface-variant}"
  project-meta:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.body-sm}"
  action-like-selected:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.like}"
    size: "{spacing.touch-target}"
  action-like-selected-dark:
    backgroundColor: "{colors.dark.neutral}"
    textColor: "{colors.dark.like}"
  action-save-selected:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.save}"
    size: "{spacing.touch-target}"
  action-save-selected-dark:
    backgroundColor: "{colors.dark.neutral}"
    textColor: "{colors.dark.save}"

  project-sheet-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.on-surface}"
  project-sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-lg}"
    rounded: "{rounded.xl}"
    width: 1240px
    height: 860px
  media-stage:
    backgroundColor: "{colors.stage.surface}"
    textColor: "{colors.stage.on-surface}"
  media-stage-control:
    backgroundColor: "{colors.stage.surface-raised}"
    textColor: "{colors.stage.on-surface-muted}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
  media-stage-link:
    backgroundColor: "{colors.stage.surface}"
    textColor: "{colors.stage.link}"
  media-stage-focus:
    backgroundColor: "{colors.stage.focus}"
  code-line:
    backgroundColor: "{colors.stage.surface}"
    textColor: "{colors.stage.on-surface}"
    typography: "{typography.code}"
    rounded: "{rounded.sm}"
    padding: 12px

  input-field:
    backgroundColor: "{colors.surface-input}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.md}"
    padding: 12px
  input-field-dark:
    backgroundColor: "{colors.dark.surface-input}"
    textColor: "{colors.dark.on-surface}"
  input-outline-dark:
    backgroundColor: "{colors.dark.outline-strong}"
  input-error-text-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.error}"
  focus-ring-dark:
    backgroundColor: "{colors.dark.focus}"
    size: 2px
  divider-dark:
    backgroundColor: "{colors.dark.outline}"
    height: 1px
  notice-dark:
    backgroundColor: "{colors.dark.notice-container}"
    textColor: "{colors.dark.on-surface}"
  issue-label-dark:
    backgroundColor: "{colors.dark.success-container}"
    textColor: "{colors.dark.on-success-container}"
  input-outline:
    backgroundColor: "{colors.outline-strong}"
  input-error-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.error}"
    typography: "{typography.body-md}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    size: 2px
  divider:
    backgroundColor: "{colors.outline}"
    height: 1px

  notice:
    backgroundColor: "{colors.notice-container}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 14px
  issue-label:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.on-success-container}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"

  museum-placard:
    backgroundColor: "{colors.museum.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.placard}"
    padding: 26px
    width: 340px
  museum-placard-phone:
    rounded: "{rounded.sheet}"
    padding: 20px
---

# HakoJam

The tokens above match the current frontend, except where noted under [Not built yet](#not-built-yet).

## Overview

HakoJam is a **storybook museum in a sky garden**, where open-source projects hang as paintings. People come to be surprised and to find ideas, not to audit code. They should understand what a project does from its picture and one sentence, without opening a repository.

The look has three materials:

- **A blank wall:** pure white in light, pure black in dark, so project pictures bring the color.
- **Navy ink:** text and primary actions, softer than black. In dark, text is near-white.
- **Gilding:** a gold frame that appears around a picture when someone steps up to it.

**The garden sets the mood; the wall does the work.** Whimsy lives in the garden header, the gold frame and the 3D museum. The feed, filters, project page and forms stay calm, legible and predictable. When charm and scanning speed conflict inside the feed, choose scanning speed.

The audience ranges from developers to curious people in fields such as finance, science and art. Never assume the reader knows GitHub vocabulary.

## Colors

A plain white or black base, one dark ink, one precious metal and one blue accent. The colorful element on any screen should be the project's own artwork.

- **Primary, Navy Ink (#1B2B3A):** headlines, body text, primary buttons and the selected tab.
- **Secondary, Gilding (#E2B052):** the frame around a hovered or focused picture, the saved count and focus on the stage. On white it is too faint (2:1) for text, icons or focus rings; on black it passes at 10:1.
- **Tertiary, Clear Sky (#1D6A9E):** links, topic tags, form focus and the focus ring on light surfaces.
- **Neutral, Gallery White (#FFFFFF):** the page. In dark it is black (#000000), and dialogs use a slightly raised `dark.surface` (#121212).

**Text has three strengths.** `on-surface` for titles, `on-surface-variant` for sentences, `on-surface-muted` for metadata. Do not go lighter than `on-surface-muted`.

**State colors carry one meaning each:** `like` (berry), `save` (antique gold) and `error`. Always pair them with an icon, a label or a filled shape.

**The stage** is the deep navy area behind screenshots and live previews. Use the `stage` group only there and for code lines. It looks the same in both themes.

**Light and dark.** Top-level colors are the light theme; the `dark` group holds the same roles after closing time. Dark is pure black with neutral gray controls and near-white text.

- Follow the device setting until someone uses the switch in the top bar, then remember their choice.
- Set the theme before first paint, so a dark page never flashes white.
- Primary buttons invert: navy on light, near-white on dark.
- Pictures keep a white backing in both themes, because many project logos are dark on transparent.
- The 3D museum keeps its own times of day and its warm cream paper in both themes. Use `museum.surface` only there; the museum's other paper shades live under `.mz` in `@src/styles.css`.
- Use role variables from `@src/styles.css` in new styles, not fixed hex values.

**The sky group** gives each tab its time of day. These colors are placeholders while the matching garden image loads.

| Collection | Sky in light | Sky in dark |
|---|---|---|
| Explore, search | Afternoon | Night |
| Ideas | Dusk | Dusk |
| Lend a hand | Morning | Night |
| Saved | Night | Night |

Text is `sky.on-night` over night, and `sky.on-day` over every other sky.

Garden images vary behind the headline, so check contrast against the actual image, not just the placeholder. Keep the headline over open sky, re-cropping or re-rendering the image when the garden's height changes; if a sky is too dark or busy there, add a soft paper-colored glow (cream text on night uses a navy one).

## Typography

One voice everywhere: the **system sans**. It is already on the device, so nothing has to download. Size and weight, not a second typeface, show what matters.

- **Weights:** 400 for reading, 600 for labels, 650 for project names on cards, 700 for headlines, dialog titles and the wordmark.
- **Museum:** titles and labels use the same sans.
- **Code:** clone commands and README code only.

| Level | Used for |
|---|---|
| `sm.headline-display`, `lg.headline-display` | Garden headline, on phones and on laptops |
| `headline-lg` | Pitch on the project page, dialog titles |
| `headline-md`, `sm.card-title` | Project name on a card, on larger screens and on phones |
| `body-lg` | Search, inputs, placard text |
| `card-pitch`, `sm.card-pitch` | Card description, on larger screens and on phones |
| `body-md` | README, notices |
| `body-sm` | Owner, stars, dates |
| `label-lg`, `label-md`, `label-sm` | Tabs; buttons and chips; tags and counts |

The garden headline scales with the window: 33px on phones, `clamp(36px, 4.3vw, 66px)` above that. Balance its lines and keep it to two.

Text inputs must be at least 16px, because iOS zooms the page when a smaller one is focused. Use tabular numerals for counts. Let long repository names wrap rather than overflow.

## Layout

The page has four layers from top to bottom: **top bar, garden, collection controls, wall of projects**. Tabs start at the left edge on a low hill that overlaps the garden, with a hairline beneath them, then the categories, the topics of the chosen one, and one row for order, All topics and Surprise me. Tabs, filters and cards share the same left edge.

### Breakpoints

| Range | Token group | Columns | Behavior |
|---|---|---|---|
| Up to 359px | `phone` | 1 | A single column, since two would be too narrow to read |
| 360–700px | `phone` | 2 | Tall garden image, centered headline, icon-only Share button |
| 701–860px | `tablet` | 3 | Wide garden image; single-column project page |
| 861–1150px | `tablet` | 4 | Two-panel project page |
| 1151–1500px | `laptop` | 5 | Full layout |
| 1501px and up | `desktop` | 6 | Feed stops growing at `feed-max` |

At or below 860px, the project page, share form and museum placard use their phone layouts, and controls grow to `touch-target`. Do not add other breakpoints.

### Getting to projects faster

- **Keep the garden at full size.** It is the product's signature. Its height is `clamp(400px, 40vw, 680px)`, and 510px on phones; the `garden-height` tokens are examples at each size.
- **Start the wall right after it.** Tabs, filters, then cards, with nothing in between.
- **Never reshuffle.** Each new card goes to the shortest column, then stays there; cards already on screen never change column. Reserve each picture's space so text does not jump when it loads.
- **Keep the reading order.** Visual columns must not change the ranking for keyboards and screen readers. The DOM order follows the ranking.
- **Return people to their place.** Closing a project restores the scroll position, filters and focus on the card they opened.

### Spacing

Use the 4–8–16–24–32–48 scale. Cards sit one `gutter` apart sideways and one `row-gap` apart vertically. The row gap is larger so that each description clearly belongs to the cover above it.

Rows of tabs or filters that overflow scroll sideways, with the last visible item cut off or faded to show there is more. The page itself never scrolls sideways.

## Elevation & Depth

The feed is **flat**: covers sit directly on the page, with no card surface or shadow. Depth is saved for things that float. Shadows are navy-tinted in light and plain black in dark.

| Level | Used for | Shadow |
|---|---|---|
| Flat | Page, covers, tabs, filters | None; covers have a faint 1px inner edge |
| Floating | Search and theme switch over the sky, museum controls | `0 6px 24px rgba(27, 43, 58, 0.14)` |
| Framed | Hovered or focused cover | `0 0 0 3px` in `secondary` |
| Placard | Museum label | `0 18px 50px rgba(27, 43, 58, 0.28)` |

- **Dialog backdrop:** `rgba(16, 28, 40, 0.6)`. Dialogs get their depth from this backdrop, not a shadow.

Layer order from back to front: page, top bar, museum, project page or share form.

## Shapes

**Things you press are round; things you look at are tall, soft rectangles.**

- **Pills (`full`):** buttons, tabs, search, tags and avatars.
- **Soft rectangles (`md`):** filters, so they read as a different level from tabs.
- **Covers (`cover`):** `lg` on phones.
- **Dialogs (`xl`):** project page and share form. Square (`none`) when full-screen.
- **Placard (`placard`):** nearly square, like a printed museum label. On phones it becomes a bottom sheet with `sheet` on its top corners only.
- **Inputs and small panels (`md`, `lg`, `sm`):** form fields and notices; larger panels; code lines and thumbnails.

The curved hill between garden and wall, in the page color, is a signature shape. Use it once per page.

## Motion & Micro-interaction

The garden drifts gently; the interface responds promptly.

| Token | Applies to |
|---|---|
| `press` | Buttons scale to 0.97 |
| `state-change` | Hover, selection, like and save |
| `frame-appear` | Gold frame around a cover on hover or keyboard focus |
| `surface-enter`, `surface-exit` | Dialogs rise 12px and fade |
| `placard-enter` | Museum label, after the camera settles |
| `sky-change` | Cross-fade between times of day |

- **Ambient motion** (petals by day, fireflies by night) stays inside the garden, never over the feed, and pauses when off screen.
- **Changing collection** updates the feed at once. Never make people wait for the sky to fade.
- **Like and save** respond immediately, with one small pop.
- **Touch devices** have no hover, so nothing may be available only on hover.
- **Reduced motion:** remove petals, fireflies, pops, shimmer and sky fades. State changes become instant, and all information remains.

Animate only `transform` and `opacity` for movement.

## Voice & Content Strategy

- **Tone of voice:** warm, plain and curious, like a good museum guide. Avoid hype, jargon and exclamation marks.
- **The pitch:** say what someone can do with it, in one or two sentences and at most 180 characters. A familiar comparison helps: "Your own Google Photos, running on a box you own."
- **Capitalization:** sentence case everywhere. Keep project names as their makers write them.
- **Logo:** an open box (*hako* is Japanese for box) with a circle, a square and a triangle jumping out. In the top bar it is one flat drawing in the color of the wordmark beside it, `HakoJam` in bold sans. The browser tab icon is the same drawing in full color. Add no other detail.
- **Terminology:** "project", not "repo", except where a GitHub link is required. "Save", not "bookmark". "Share a project", not "submit". "Museum" is the 3D space; "collection" is a themed set of projects.
- **Button labels:** name the outcome: "Open the product", "View code", "Walk through the museum".
- **Museum wording:** welcome in the garden and museum ("Hanging the new room…"). In the feed and forms, say things plainly.
- **Numbers and dates:** compact stars ("30.3k") and relative time ("updated 2 weeks ago").

| State | Copy |
|---|---|
| Nothing saved | "Nothing saved yet. Save a project and it will hang here." with a "Browse projects" button |
| No search results | "No projects found for “lab notebook”." with a suggestion to try a broader word |
| A typed idea matches nothing | "Nothing close to that yet." with "Try saying it another way, or start from one of our ideas." |
| GitHub limit reached | "GitHub only allows so many lookups an hour. Try again in 20 minutes." |
| End of the feed | "That’s all 124. New ones are hung every few hours." |

## Components

Source files hold the current implementation. When they disagree with this document, this document is the target.

- **Base styles** → `@src/styles.css`
- **Page, tabs and filters** → `@src/App.tsx`
- **Categories and topics** → `@src/topics.ts`; quality score and hide list → `@src/goals.ts`; order, Surprise me and ideas → `@src/explore.ts`
- **Finding and photographing projects** → `@robot/collect.mjs`, `@robot/photograph.mjs`
- **Lend a hand** → `@src/components/LendAHand.tsx`
- **Garden** → `@src/components/Garden.tsx`
- **Project card** → `@src/components/Card.tsx`
- **Project page** → `@src/components/ProjectSheet.tsx`
- **Make your own** → `@src/components/MakeYourOwn.tsx`; the message and the license rules → `@src/make.ts`
- **Share form** → `@src/components/Composer.tsx`
- **Museum** → `@src/components/Museum.tsx`, `@src/museum/museum.css`

### Shared interaction rules

- **Touch targets:** at least 44×44px on touch screens. A control may look smaller if its pressable area is not.
- **Focus:** a 2px ring with a 2px offset, `focus` on light surfaces and `stage.focus` on the stage. Over the garden, place the ring on a paper-colored outline so it shows on any sky.
- **Selection:** expose it to assistive technology (`aria-pressed`, or `aria-selected` for true tabs), not by color alone.
- **Disabled:** 50% opacity with no hover response. Prefer explaining what is missing.

### Top bar

Transparent over the garden, solid after 30px of scroll. It holds the logo, search, the theme switch and Share a project, and stays 64px tall in both states. When the Share button shows only an icon, it keeps the accessible name "Share a project".

### Garden

One headline and one button, "Walk through the museum". Nothing else goes here: no statistics, filters or announcements. The image is decorative and hidden from screen readers.

### Buttons

- **Primary:** one per view region, for the main next step.
- **Secondary:** `surface` with a 1px `outline` border, for alternatives such as "View code".
- **Icon:** only for familiar actions, and always with an accessible name.

### Search

Submitting shows results under "Projects for “…”". Provide a clear button that returns to the previous collection, and keep the search text visible until then. Projects with a live site come first.

### Tabs

Left-aligned text tabs: Explore, Ideas, Lend a hand, Saved. The selected one is bold on a soft pill. Exactly one is selected, except on search results, where none is. The Saved count appears only above zero.

### Explore

Explore is for browsing by subject; Ideas is for people who can't name one.

1. **Categories**, a row of filter chips: Everything, then the categories in `@src/topics.ts`. One choice at a time; pressing it again returns to Everything. The row wraps on wide screens and scrolls sideways at 860px and below. Choosing one opens a second, quieter row (hairline border, no fill) with its **topics**, each with its number of projects. Use plain names a visitor would say. A topic with fewer than three projects stays hidden until the robot fills it.
2. **Order**, a three-part switch:
   - **Mixed** (default): kinds of projects take turns, and a famous project is followed by one few people know. Good projects come first. The order changes with each visit and stays put during it.
   - **Most starred**: most stars of all time.
   - **Hidden gems**: 200 to 3,000 stars with a high quality score.
3. **All topics**, a secondary button that swaps the wall for a map: every category as a heading, its topics and counts beneath, in columns. Picking one returns to the wall.
4. **Surprise me**, a secondary button with a `secondary` outline: 12 good projects of as many kinds as possible. None returns until all have been dealt. "Another 12" and "Back to exploring" follow the cards.

### How projects are chosen

Rules choose, not people. The robot searches GitHub for every topic at three levels of fame, so well-known projects can't take every place. Lists, courses, unsafe and archived projects are left out.

The quality score, out of 10, asks whether a visitor who isn't a programmer would enjoy landing here: a real picture of the product (3), a website that answers (2), something to use rather than a part for programmers (2), can be tried right here (1), a clear description (1), a license (1). Seven or more is good. Parts for programmers appear only under Build software, AI helpers and Learn & discover, unless their own labels clearly say otherwise. A project needs a clear sign that it belongs to a topic; one loose word is not enough.

### Ideas

A question, "What do you have in mind?", with one field and one button. The answer names the closest topics as chips and hangs the projects that match. It compares words; never present it as an AI that understands.

Below it are ideas to start from, in groups: Make something, Unwind, Get sorted, Get curious, Take back control. Each shows up to three product pictures, the idea as a person would say it, one line, and how many projects wait behind it. Each idea is a rule, so it fills itself, and an empty one is not shown. Opening one offers "All ideas" to go back.

### Lend a hand

Open requests for help, two to a row on wide screens. Each has the product's picture, rounded and unframed like a card's cover until someone steps up to it, then the project's name, the request as a link, one line on what the project does, and when it was asked. It uses the same chips and menus as Explore.

### Project card

A tall, image-first card: a cover, then a few words, with no box around them.

1. **Cover**, rounded, from 3:4 (tall) to 1.6:1 (wide). Try these in order:
   1. The cover chosen by the person who posted it.
   2. The robot's copy of the README's best picture.
   3. The robot's picture of the website on a phone, cropped to 3:4. It is already tall, and its text stays readable in a narrow card.
   4. For a project the robot hasn't met: a README picture, then GitHub's own card.
2. **Name**, in `headline-md`.
3. **Pitch**, in `card-pitch`: one sentence of at most 90 characters and three lines. Shorten longer text at a natural break, and drop emoji and a repeated project name. The full text stays on the project page.
4. **Footer**: the maker's picture, name and stars on the left; Like, then Save, on the right. Both are always visible. Leave out the maker's picture on phones, where there isn't room.

Behavior:

- The project name is a real link, and its pressable area covers the card. Like and Save sit above that area as separate buttons, never nested inside the link.
- On hover or keyboard focus, the gold frame appears around the cover. Keyboard focus adds a focus ring around the whole card.
- Pictures wider than 1.9:1 are shown whole, over a blurred copy of themselves, so nothing important is cropped.
- Do not add badges, languages, topics or domains. They belong on the project page.
- **Loading:** a shimmer with the project's name, already in the picture's final shape.
- **Nothing loaded:** the project's name fills the cover.

### Project page

A two-panel dialog: what it **looks like** on the dark stage, and what it **is** on `surface`. "Open the product" is the primary action and "View code" the secondary. If there is no live site, "View code" becomes primary.

- On phones, use one scrolling page with the picture first. Limit the stage to about 45% of the screen height so the pitch is visible immediately.
- Escape, the close button and a click on the backdrop all close it. The browser's Back button should too.
- Focus moves into the dialog, stays there, and returns to the card on closing.
- Arrow keys change pictures, except while typing or using a live preview.
- Name each thumbnail ("Picture 2 of 6").
- Live previews load only when asked for, and always offer "Open in a new tab".

### Make your own

The step from "I like this" to "I'm making one", for people who have never written code. A secondary button beside "Open the product" opens the tab "Make yours".

- One question, "What would you make?", with four ready answers for an empty box. No answer is fine too: the message then asks the AI tool for three ideas.
- "Copy the message" is the tab's one primary button. After copying, say what to do next and link a few AI tools as equals.
- HakoJam runs no AI and sends nothing. What someone types stays in the page until they copy it.
- Always say in one plain sentence what the project's license allows. If the license is unknown, say so and give the careful answer.
- If the browser refuses to copy, show the message already selected.

### Share form

One step at a time: paste a link, then review what was found. Every field has a visible label. Inputs use a 1px `outline-strong` border; on focus it changes to `focus` with a 3px `tertiary-container` halo. Errors appear under the field in `error`, say what went wrong and how to fix it, and are announced to screen readers.

### Notices

A `notice-container` strip above the feed, with a visible close button rather than "tap to dismiss". Announce it politely to screen readers.

### Museum

The museum is an **alternative way to browse, never the only one**. Everything in it can also be reached from the feed.

- It has two places. Explore is the garden, with a bit of every idea. Lend a hand is a woodworker's shop of open requests. No handpicked or time-based rooms.
- Paintings hang in carved gold frames with dark green crackled panels. Keep the carving in the museum; frames in the feed stay plain.
- In the shop, the object says what kind of request it is: a bird is a good first fix, a cart a regular job, an ivy-covered boat has waited over 60 days. Its paper tag always says so in words too.
- The two places are joined by a path and a door. Anywhere new should be reachable on foot as well as from the tabs.
- A tag shows the product's picture, its name, the kind of request and a short title, in that order. Tags never overlap: the back row stays folded until someone walks round to it, and stepping up hides all but one.
- Show request titles without filing marks ("[Bug]:", "feat(ui):", backticks). Say what the project is before what it needs.
- Everything in the shop is wood, rope, paper, iron or leaves, slightly crooked and warmly lit. Nothing modern, and nothing borrowed from an existing game.
- Controls float on translucent paper at the edges, keeping the center clear.
- The placard follows the card's order: name, owner, pitch, Like and Save, then actions.
- Show movement hints until the visitor first moves.
- Leaving returns people to the same place in the feed.
- Without 3D support, explain why and offer "Back to the feed".

## Do's and Don'ts

- Do organize by what people want to do, never by when a project was made.
- Don't pick projects by hand. Fix the rule, or add a misfit to the hide list.
- Do let project screenshots be the most colorful thing on the page.
- Do keep each description to one short sentence.
- Do keep Save beside Like on every card.
- Do reserve the gold frame for the one picture someone is looking at.
- Do check every change in both light and dark.
- Do meet WCAG AA: 4.5:1 for text, 3:1 for icons, input borders and focus rings.
- Do check new screens at 320, 375, 768, 1280 and 1600px wide.
- Don't use gold for text, icons or focus rings on white.
- Don't tint the page background. It is pure white or pure black.
- Don't place petals, clouds or garden scenery behind feed text.
- Don't tilt or scatter covers for effect. An even wall is easier to scan.
- Don't add a second typeface, or use more than one primary button per region.
- Don't hide a feature behind the museum, hover or a gesture.

### Not built yet

The rest of this document describes the frontend as it stands. These parts are still targets:

1. Tabs and filters that stick below the top bar while scrolling.
2. The browser's Back button closing an open project.
3. A button to clear the search.
4. Framed placeholders instead of "Hanging the pictures…", and the friendlier empty and error messages.
5. A phone project page whose picture area is about 45% of the screen; it is 56% today.
6. Share form errors placed directly under their field.
7. "View code" as the primary button when a project has no live site.
8. "Keep wandering" at the end of a project page: a few similar projects and one from another field.
9. An AI pass in the robot that sorts projects into topics and writes the one-sentence pitch. Until then rules do the sorting, and pitches are the makers' own words.
10. Focus rings in the museum that show on its cream paper. `@src/museum/museum.css` still draws them in gold.
