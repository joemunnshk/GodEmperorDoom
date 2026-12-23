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
| `categories` | One or more of `cards`, `stickers`, `comics`, `figures`, `cosplay`. `comics` shows as Comics/books and includes sketchbooks. `figures` covers action figures, LEGO, statues, busts, vinyl and game miniatures. A category with nothing in it is hidden |
| `variant` | `true` on a variant cover. Adds the tag and a "Variant covers only" box under Comics/books |
| `sketch` | `true` on a 1/1 sketch card. The "Show 1/1 sketches" box under Cards hides these when unticked |
| `standard` | `true` on a standard comic cover, for the "Standard covers only" box. Every Comics/books item needs `standard` or `variant`, or it vanishes under both boxes |
| `duplicate` | `true` on a card that repeats another card's picture. Hidden on Cards until "Hide duplicates" is unticked |
| `text` | `true` on a card that is mostly words, such as the HeroClix character card. Hidden on Cards until "Hide text cards" is unticked |
| `rarity` | Optional, such as `Super rare`. Shown next to the category |
| `name`, `detail` | Title and one line about it |
| `note` | A sentence or two about the piece and how he looks in it |
| `short` | Optional. A version of `note` of about 90 characters for the plaque on the wall, when `note` is longer. The details page always shows `note` |
| `ebay` | Search words for the eBay link. Leave it out if the piece is not on sale yet, and the button is hidden |
| `credit` | Photo credit |
| `photos` | List of `file`, `caption`, `alt`, `width` and `height`. The first is the one that hangs on the wall. If it is landscape, add `rotate`: `true` for a Rotate button that turns it on its side |

Items hang two to a row, on one wall per release year, taken from the first four digits of `year`. Crop photos to the item, since each one is framed.
Every visit and refresh opens on Cards (`category` in `app.js`). The address never holds a category, only a single piece (`#secret-wars-9`).
Link to a piece with its id, as in `#anthology-90`.

## The look

`marble.webp` joins top to bottom and repeats down the whole page. A white marble gallery with gold leaf: Cinzel for titles and years, Hanken Grotesk for everything else. Gold is for the title, frames and the eBay button.
When you change `styles.css` or `app.js`, raise the `?v=` number in `index.html` so visitors get the new copy.

## The opening

The site opens on black and asks for a click, because browsers block sound until a visitor clicks. Title cards then cut to the beat of "All Caps" by Madvillain, and the white gallery appears. The Skip button, the right arrow key, Escape or a click on the titles goes straight to the gallery. It shows once per visit, and is skipped for links to a single piece. The "Replay intro" button, always on screen beside the music button, brings it back. If YouTube does not load, everything carries on in silence. The gallery appears with the green magic already going (`castMagic`), unless the titles were skipped. Clicking the card in the entrance also starts the song if it is not already playing.
The song plays in YouTube's own player, which must stay visible under YouTube's rules. Do not host a copy of the song. `SONG`, `SONG_START` and `BEAT` in `app.js` set the video, the starting second and the timing.

Typing "doom", or pressing the line about it in the footer, sets off a short easter egg. The gold letters then crumble into green embers (`crumble.js`, WebGL). It redraws the letters itself, so keep its gold and `.egg-word .foil` in step.

Figures all hang in a 3:4 frame. The whole photo shows on white by default. On a photo, `crop` (such as `74% 50%`) fills the frame instead, centred on that point, and `backdrop` changes the colour behind it.

Clicking the card in the entrance dims the room and casts emerald smoke from Doom's hand (`magic.js`, WebGL). `HAND` and `EYES` are positions in that photo, so change them if the photo changes. It reads `marble.webp` to light the veins, so keep `slab` in step with `--marble` in `styles.css`. With reduced motion on, or without WebGL, only a soft green glow shows. `smokeBehind` plays the same smoke behind the last title of the opening and the typed "doom".

The throne back behind that card is an inline drawing in `index.html`, sized from the card by `--frame` in `styles.css`. Its emblem (`.crest`) sits above "God Emperor" and glows green during the magic.

## For people who come from the film

"Start here" shows five pieces, numbered in story order, with a line of story each (`STORY` in `app.js`). They stay blank until "Show me the story" is pressed, because the comic may spoil Avengers: Secret Wars. For the same reason, plaques in the collection describe the object, never the plot. The comic's ending stays behind a spoiler button. "Read the story" is an eBay Partner Network search for the collected book.

"Kneel before Doom" (`kneel.js`) turns a visitor's name into a picture of their own plaque, drawn in the browser. The name is never sent anywhere. The lands come from Battleworld, and the joke about each one is ours.

`share.jpg` is the 1200 x 630 picture shown when someone posts a link to the site.
