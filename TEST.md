# Test: Loudness

The loudness scope: peak dBFS and BS.1770 momentary / short-term LUFS over time.

## Automated

From the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a submodule):

```sh
node tools/module-test.mjs Loudness.WBSps.ca
```

It runs what [test/module-test.json](test/module-test.json) lists:

- links: every link in this repo's Markdown and HTML resolves, files tracked by git, `#anchors` on their headings
- browser: the XTM built and opened headless, ANALYZERS → LOUDNESS pressed: `.dbfs-canvas-wrapper`, `canvas`, `.hud-row`; no part spilling out of a module, no script error

Exit 0: every part passed or was skipped. A failure says why under the summary table; the screenshot is in the scratch folder.

## By hand

Start the Audio Tap (`http://localhost:8467`) and open the XTM.

1. Open ANALYZERS → LOUDNESS and play programme: the L / R peaks and the LUFS lines scroll.
2. Play 1 kHz at −18 dBFS on both channels: momentary and short-term read about −18 LUFS.
3. Switch the time scale log / linear; set the capture length (at most five minutes); CLEAR empties it.
4. Rest the pointer on the graph: the HUD reads the values there.

## Links

[.github/workflows/links.yml](.github/workflows/links.yml) checks every Markdown link on each push, pull request and weekly
(two at a time; a 429 counts as fine). Outside links from here: add `--external` to the command above.
