# Video brief: Pixel HQ Plus promo

Hand this file to an agent, with [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)
installed (Apache-2.0; it renders with [Remotion](https://www.remotion.dev), whose licence is free for
individuals and small teams but may need a company licence). Ask it to follow video-shotcraft's
`references/pipeline.md` in **autonomous free-creation** mode.

## Output

- 45–60 s, 1920×1080, 30 fps, H.264 / yuv420p, under 15 MB.
- Two renders: with BGM and without it (a `bgm` inputProp).
- Put the result in `docs/demo/`, as `pixel-hq-plus.mp4` and `poster.png`. Link both near the top of
  `README.md`.

## Must

1. **Nothing stretchy.** No slow Ken Burns zooms or pans over screenshots. Scale uniformly, and never
   above 1.0× of a screenshot's own pixels (they are 2× retina captures). Use crisp entrances, cuts,
   slides, card motion and cursor actions, and hold still on key information.
2. **The real click flow:** a pixel cursor moves to `README.md` in the Files panel and clicks, then the
   File Editor shows it. Use `screens/flow-before.png` (the README.md row is at about x=2720, y=91)
   and `screens/flow-after.png`. They have the same framing, so cut at the click.
3. **Usage:** `screens/usage.png` is tiny (242×65), so don't upscale it. Rebuild the two rows large in
   the design system: logo square, name, pixel bar, a rolling token count (Claude 91.7M · $23.4,
   Codex 456K · no price). The real crop can sit small beside it.
4. **Spotify after opening:** `screens/musicbox.png` (ctrl-shift-m, with the SPOTIFY strip), then a
   cursor clicks MORE, then `screens/spotify-mini.png`.
5. **Automations, mocked:** `screens/automations.png` has 4 demo automations (schedule, agent done,
   files, commit). Cycle through the trigger types, or press Run and show a mocked run going
   running → done.
6. **The team:** `pets/*.png`. Show Claude, Codex, Cursor, Rovo, OpenCode, Antigravity, Hermes,
   Cerebras and the sheep with their job titles (see the README's team table). Use pixelated
   rendering at integer scales only.
7. **Also show:**
   - the overview (`../screenshots/overview.png`);
   - the editor and diff (`../screenshots/editor-diff.png`);
   - Browser Pane, as a text card marked optional (Cmd-click a link → terminal-browser in a pane);
   - the install (`git clone … && ./install.sh`; video-shotcraft's `terminal-3d` card fits);
   - agents in panes;
   - an outro lockup: "PIXEL HQ PLUS · a layout for Herdr App · 22 mods · one install", plus the
     credits line "Built on Pixel HQ · Herdr Power Tools · Automations".

Use only the screenshots in this kit and in `docs/screenshots/`. Fresh full-window captures can show
private space names and session titles.

## Design system (Pixel HQ's RECIPE)

Use Catppuccin Mocha:

| Role | Colour |
|---|---|
| canvas | `#11111b` |
| background | `#1e1e2e` |
| chrome | `#181825` |
| surface | `#262637` |
| raised | `#313244` |
| line | `#45475a` |
| text | `#cdd6f4` |
| dim | `#a6adc8` |
| faint | `#6c7086` |
| working (blue) | `#89b4fa` |
| needs you (red) | `#f38ba8` |
| done (green) | `#a6e3a1` |
| peach | `#fab387` |
| mauve | `#cba6f7` |
| yellow | `#f9e2af` |
| teal | `#94e2d5` |

- **Type:** JetBrains Mono. Labels in bold upper case with letter-spacing.
- **Shapes:** pixel blocks with notched corners (2–6 px), hard 1–2 px borders and hard offset shadows.
- **Avoid:** soft rounded corners and glossy glows.
- **Motion:** playful but crisp.

## Suggested shot cards (check them in the gallery)

| Section | Card |
|---|---|
| Title | `type-entrance-moves` |
| Team | `card-stack` |
| Click flow | `cursor-flyover` |
| Usage | `gauge-readout-moves` or `slam-entrance-moves` (DigitRoll) |
| Automations | `pill-slot-cycle` |
| Install | `terminal-3d` |
| Outro | `logo-shrink-wordmark-lockup` |

Pick, read and adapt each card from its demo code, as the skill requires.
