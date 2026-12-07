# Luxury Wedding Invitation Video (Remotion)

A 1080 × 1920, 30 fps, 19-second vertical invitation video for Instagram Reels and WhatsApp.
The opening card, wax seal, arch, florals, lanterns, typography, particles and transitions are
all code (React + SVG in Remotion). You only change one config file.

## Scene structure (modelled on the reference video)

| Time | Scene |
| --- | --- |
| 0 – 1.6 s | Closed ivory gatefold card: ornate gold border, white-rose corners, gold wax seal with the couple's initials. Slow push-in, light sweep across the seal, gold dust. |
| 1.6 – 3.3 s | The card opens like two doors (3D), splitting the seal, revealing the scene behind. |
| 2.5 – 7 s | Camera settles with parallax. The couple fades in on the left; the invitation text reveals line by line inside the Mughal arch on the right. Jasmine strands and brass lanterns sway; lanterns flicker. |
| 7 – 14 s | Hold on the full invitation (readable time for every detail). |
| 14 – 19 s | Falling petals and a warm golden glow, then an ivory end card with the seal and **“Two Hearts • One Beautiful Journey”**, then a soft fade to black. |

## Change the details

1. Copy `wedding.config.json` to `wedding.config.local.json`.
   The local file is **git-ignored**, so your names, date and venue never reach the public repo.
   If no local file exists, the template `wedding.config.json` is used.
2. Edit the values:

| Key | What it is |
| --- | --- |
| `couple.brideName`, `couple.groomName` | Names in script |
| `couple.firstName` | `"groom"` or `"bride"`: whose name appears first |
| `couple.initials` | Two letters for the wax seal and monogram |
| `wording.headline` | Lines above the names (one array item per line) |
| `wording.monogramLine` | Optional text instead of “A \| S” at the top |
| `wording.tagline` | Closing line; a `•` splits it into two lines |
| `wording.footer` | Small line at the bottom of the arch |
| `event.dayOfWeek`, `event.date`, `event.time` | Shown as written, e.g. `"23 February 2027"` |
| `event.venueName`, `event.address` | Venue in capitals; address lines underneath (array, may be empty) |
| `media.couplePhoto` | Transparent PNG in `public/` (see below) |
| `media.coupleVideo` | Optional transparent WebM in `public/`; replaces the photo |
| `media.coupleVideoStartSeconds` | When the clip starts playing |
| `media.music`, `media.musicVolume`, `media.musicStartSeconds` | Audio file in `public/music/`, fades in and out automatically |
| `layout.coupleHeight`, `layout.coupleLeft`, `layout.coupleBottomOverflow` | Size and position of the couple |
| `video.durationSeconds`, `video.fps` | Closing timings follow the duration automatically |

Values like `[DATE]` are placeholders: `npm run render` refuses to make the final video while any remain.

## Replace the couple

### Photo (works locally, no external service)

```bash
pip install "rembg[cpu]" pillow numpy
python scripts/cutout.py path/to/photo.jpg public/couple/couple.png
```

This removes the background, cleans coloured edge spill and trims the image.
A still photo does not move; the video only fades it in, warms its colour and adds parallax.

### Realistic motion (needs an AI image-to-video service)

Real character motion (a twirl, walking in, turning to each other, dupatta movement) cannot be faked
with CSS. Generate it from the couple's photo with an image-to-video model (for example Kling, Runway,
Veo or Figma Weave), using a plain background, full-length framing and 6–14 s. Then:

```bash
python scripts/matte_video.py generated.mp4 public/couple/couple.webm
```

and set `"coupleVideo": "couple/couple.webm"` in the config. Check that both faces remain recognisable
before using a clip.

### Music

Put an audio file you have the rights to in `public/music/` and set `"music": "music/yourtrack.mp3"`.

## Commands

```bash
npm install
npm run studio          # live preview in the browser (uses your local config)
npm run stills -- 1 2.4 9 17.6   # quick JPG checks in out/stills/
npm run draft           # out/draft.mp4, placeholders allowed
npm run render          # out/invitation.mp4, final (H.264, yuv420p, AAC, faststart)
```

If Remotion cannot find a browser, set `REMOTION_BROWSER=/path/to/chrome` or let it download its own.

## Files

```
wedding.config.json        template config (placeholders, committed)
wedding.config.local.json  your real details (git-ignored)
public/couple/             couple photo / clip (git-ignored)
public/music/              background music (git-ignored)
src/Invitation.tsx         master composition (scenes layered in time)
src/timeline.ts            all scene timings
src/scenes/                CardOpening, MainScene, Closing
src/components/            WaxSeal, Botanicals (roses, leaves), Decor (arch, lanterns, jasmine,
                           urli, petals, gold dust), Ornaments (border, icons), Details, Couple
scripts/                   render, stills, studio, cutout.py, matte_video.py
```
