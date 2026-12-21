# LD: a record-store portfolio

A music-themed developer portfolio built with **vanilla JavaScript ES modules**. There is no framework and no build step. The HTML file is only a shell: every section is rendered by JavaScript from one data file.

| Section | What it is |
|---|---|
| Hero | Turntable. **Click the tonearm** to drop it: the record spins and a generated track with vinyl crackle plays. Click again to stop |
| About | Bio and quick facts |
| Projects | Hackathon and personal projects as album sleeves. A record slides out only while hovered. Click for a details dialog |
| Experience | Internships and leadership roles |
| Skills | A shelf of cassettes and an empty tape deck. Click a cassette: it flies into the deck with sound, the door closes, Play engages and the label lists that skill set. Play, Stop and Eject all work |
| Education | Degree card with a CD sliding out of its jewel case |
| Contact | Contact links, next to a working jukebox: each selection swaps the record and plays a track |

All audio is synthesized with the Web Audio API in `js/audio.js` (no audio files). Only one source plays at a time, and the bottom bar shows what's playing with a Stop button.

## Project structure
```
index.html              page shell (empty containers + nav)
css/style.css           all styles
assets/                 favicon, resume.pdf, photo
js/
  data.js               ✏️ ALL CONTENT LIVES HERE
  main.js               entry point: renders each section, starts the observers
  utils.js              $, esc (HTML escaping), each, safeUrl
  audio.js              sound engine: mechanical effects + generative music, one source at a time
  nowPlaying.js         bottom status bar (section, playing audio, Stop) + reveal-on-scroll
  tilt.js               pseudo-3D tilt + cursor-following glare for objects
  sections/
    hero.js             turntable; the tonearm is the play/stop control
    mixtapes.js         skills cassettes + tape deck
    contact.js          contact links + jukebox
    vinyl.js            reusable vinyl-record component
    about.js  crate.js  experience.js  mixtapes.js  education.js  contact.js
```

## Run it locally
ES modules don't load from `file://`, so double-clicking `index.html` shows a blank page. Start a small local server instead:

```bash
npm start
```

Then open http://localhost:3000. Python works too: `python3 -m http.server`. So does the VS Code **Live Server** extension.

## Edit content
Everything is in `js/data.js`. To add a project, copy an entry in `projects`:
- `event`: shown above the title (e.g. "CalHacks"); `highlights`: bullets in the details dialog
- `category`: filter buttons appear automatically once there are 5+ projects
- `c1` / `c2`: sleeve colours. `pattern`: `sun`, `stripes`, `circles`, `grid`, `waves` or `split`
- `sticker`: optional badge, such as "3rd prize"
- `live` / `code`: links. Leave as `""` to hide the button

Photo: add `assets/me.jpg` and set `photo: "assets/me.jpg"`.

## Deploy free on GitHub Pages
The code lives at https://github.com/LakshyaDhingra/personal-portfolio.
1. On GitHub, go to **Settings → Pages → Deploy from branch → `main` / root**.
2. After a minute or two the site is live at https://lakshyadhingra.github.io/personal-portfolio/.

## Before sharing
- [ ] Add GitHub repo / demo links for Impulsa and .sct in `js/data.js`
- [ ] Add remaining projects from LinkedIn to `projects` in `js/data.js`
- [ ] Add a photo (optional)
- [ ] `assets/resume.pdf` is git-ignored because it includes a phone number. Make a phone-free copy, remove it from `.gitignore` and commit it, or the Résumé links won't work on the live site
- [ ] Check the site on your phone
