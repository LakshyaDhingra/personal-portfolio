# LD: a 3D record-store portfolio

An interactive 3D portfolio built with **Three.js** and **vanilla JavaScript ES modules**. There is no framework and no build step: Three.js is vendored in `js/vendor/` and loaded through an import map. Every section is a station in a small 3D record shop, and all content comes from one data file.

| Station | Section | What it does |
|---|---|---|
| Framed photo, name sign | About | Click the frame (it swings on hover). The lit "Open" sign opens Contact |
| Record shelf + turntable | Projects | Each project is a record on the shelf. Hover pulls it out a little; click pulls it out, floats the sleeve beside the turntable, drops the disc on the platter and plays it. The project details float next to the turntable. Click the floating sleeve (or "Put it back on the shelf") to return it; picking another record also puts the first one back |
| Framed plaques | Experience | One per role. Clicking a plaque opens just that role |
| Tape deck + cassette rack | Skills | Click a cassette: it arcs into the deck, the lid closes and it plays. The camera then turns east and that set's skills float as tags in front of the east wall (only while you're in Skills). Play, Stop and Eject work |
| CD on a pedestal | Education | Iridescent CD slides out of its jewel case |
| Jukebox | Contact | The four buttons are the contact channels; each swaps the record and plays a track |

About, Experience, Education and Contact open a side panel (a bottom sheet on phones). Projects and Skills play out in the scene, with a small "Full view" button to get back to the whole room. Use the navbar or click an object; there are no labels in the room. Drag to look around, scroll to zoom the overview, press Esc to go back. Links like `#projects` open a section directly. Browsers without WebGL get a short message with the contact links.

All audio is synthesized with the Web Audio API in `js/audio.js` (no audio files). Only one source plays at a time.

## Project structure
```
index.html              page shell: canvas, top bar, panel, loader, import map
css/style.css           all styles
assets/                 favicon, resume.pdf, your photo (git-ignored)
js/
  data.js               ✏️ ALL CONTENT LIVES HERE
  main.js               entry point: boots the scene, panel, project card, bottom bar, deep links
  content.js            HTML for the panel sections and the floating project card
  photo.js              finds assets/photo.* or falls back to a placeholder
  audio.js              sound engine: mechanical effects + generative music
  utils.js              $, esc (HTML escaping), each, safeUrl
  vendor/               three.module.min.js (r170) + RoundedBoxGeometry, RoomEnvironment
  world/
    world.js            renderer, lights, camera rig, picking, labels, intro
    room.js             floor, wall, rug, plants, dust
    kit.js              modelling helpers + palette
    textures.js         canvas-drawn labels, sleeves, posters, signs
    motion.js           springs and tweens
    stations/           turntable, shelf, wall (about + experience), deck, cd, jukebox
```

## Your photo
Drop a photo into `assets/` named `photo.jpg` (or `photo.jpeg`, `photo.png`, `photo.webp`). It appears in the 3D frame and the About panel. Portrait (4:5) crops best. Without one, a monogram placeholder is shown.

`assets/photo.*` is in `.gitignore`, so it stays on your machine. To show it on the live site, remove that line from `.gitignore` and commit the photo.

## Run it locally
ES modules don't load from `file://`, so double-clicking `index.html` shows a blank page. Start a small local server instead:

```bash
npm start
```

Then open http://localhost:3000. Python works too: `python3 -m http.server`. So does the VS Code **Live Server** extension.

## Edit content
Everything is in `js/data.js`. To add a project, copy an entry in `projects`:
- `event`: shown above the title (e.g. "CalHacks"); `highlights`: bullets on the floating project card
- `c1` / `c2`: sleeve colours (drawn onto the 3D sleeve). `pattern`: `sun`, `stripes`, `circles`, `grid`, `waves` or `split`
- `sticker`: optional badge, such as "3rd prize"
- Each project becomes a record on the shelf; the shelf grows with filler records around them
- `live` / `code`: links. Leave as `""` to hide the button

Scene layout (positions, camera views) lives in each file in `js/world/stations/`.

## Deploy free on GitHub Pages
The code lives at https://github.com/LakshyaDhingra/personal-portfolio.
1. On GitHub, go to **Settings → Pages → Deploy from branch → `main` / root**.
2. After a minute or two the site is live at https://lakshyadhingra.github.io/personal-portfolio/.

## Before sharing
- [ ] Add GitHub repo / demo links for Impulsa and .sct in `js/data.js`
- [ ] Add remaining projects from LinkedIn to `projects` in `js/data.js`
- [ ] Add a photo (`assets/photo.jpg`), and un-ignore it if it should be on the live site
- [ ] `assets/resume.pdf` is git-ignored because it includes a phone number. Make a phone-free copy, remove it from `.gitignore` and commit it, or the Resume links won't work on the live site
- [ ] Check the site on your phone
