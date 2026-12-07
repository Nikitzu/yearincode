---
title: Themes
order: 4
group: Guides
---

# Themes

Five themes come with yearincode:

| Name | Look |
| --- | --- |
| `editorial` | Warm Editorial: cream and ink, coral highlights, a serif and sans mix |
| `duotone` | Bold Duotone: lime and purple, heavy type, playful shapes |
| `glass` | Night Glass: dark with a soft color glow |
| `phosphor` | Phosphor: terminal green in a clean monospace |
| `paper` | Swiss Paper: white, black and one red, on a grid |

```bash
yearincode --theme glass
```

## Make your own

```bash
yearincode theme new sunset --from glass
# edit sunset.json
yearincode theme preview ./sunset.json
yearincode --theme ./sunset.json
```

`theme preview` writes one image per slide in a second or two, so you can try changes quickly.

## The theme file

```json
{
  "name": "Sunset",
  "extends": "glass",
  "colors": {
    "background": "#1B1030", "backgroundAlt": "#F7E8D8",
    "text": "#FFFFFF", "textAlt": "#1B1030",
    "accent": "#FF7A59", "accentAlt": "#C2410C", "muted": "#B9AFD0"
  },
  "fonts": { "display": "EB Garamond Italic", "body": "Inter", "numbers": "Inter Black" },
  "background": { "style": "glow", "colors": ["#FF7A59", "#7B2FF7"] },
  "shapes": "none",
  "radius": 12,
  "motion": "normal",
  "alternate": true
}
```

| Key | Values |
| --- | --- |
| `extends` | A built-in theme name or a path. Keys you leave out come from it |
| `colors` | Hex colors. `background` and `text` for light slides, `backgroundAlt` and `textAlt` for dark ones, `accent` for the big numbers, `accentAlt` for accents on dark slides (optional), `muted` for small labels |
| `fonts` | A bundled font: `Inter` (Regular, Bold, ExtraBold, Black), `EB Garamond` (Regular, Medium, each also Italic) or `JetBrains Mono` (Regular, Bold, ExtraBold), written like `"Inter Black"` or `"EB Garamond Italic"`. Or a `.woff2` file next to the theme, like `"./MyFont.woff2"` |
| `background.style` | `flat`, `gradient`, `glow` or `grain` |
| `background.colors` | Up to 3 colors for gradient, glow and shapes |
| `shapes` | `none`, `circles` or `grid` |
| `radius` | Corner radius in pixels, 0 to 40 |
| `motion` | `calm`, `normal` or `lively` |
| `alternate` | `true` switches between light and dark slides, `false` keeps every slide on `background` |

yearincode checks a theme before rendering. An unknown key, a wrong value, a missing font file, or text too faint to read on its background (below the WCAG contrast guideline) is refused with the field named.
