# GodEmperorDoom

A catalogue of God Emperor Doom collectibles: the white-robed Doom from Marvel's Secret Wars (2015).
Live at https://joemunnshk.github.io/GodEmperorDoom/

Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves the `main` branch, so every push goes live.

## Adding an item

1. Put the photos in `photos/`.
2. Add an entry to `data/items.json`. Items appear in file order, oldest release first.

| Field | What it holds |
|---|---|
| `id` | Unique, lowercase with hyphens |
| `year` | Release year, as text |
| `maker` | Manufacturer or publisher |
| `categories` | One or more of `cards`, `stickers`, `comics`, `figures`, `lego`, `statues`, `vinyl`, `minis`, `art`, `cosplay` |
| `variant` | `true` on a variant cover. Adds the tag, and a "Variant covers only" box under Comics |
| `name`, `detail` | Title and one line about it |
| `evidence`, `note` | How we know it is God Emperor Doom, as a short label and a sentence or two |
| `ebay` | Search words for the eBay link |
| `credit` | Photo credit |
| `photos` | List of `file`, `caption`, `alt`, `width` and `height`. The first is the tile |

The look follows `DESIGN.md` in joemunnshk/FRC.
