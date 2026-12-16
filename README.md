**Live: https://sjgant80-hub.github.io/let-there-be-light/**

# Let there be light

One AI organism that runs on your own hardware, shown organ by organ. Each part displays only the status its own
sealed record earned: green where it passed, **red where it failed**, plain *design* where nothing is built yet.
The page re-runs its own claims in your browser, and lets you try to cheat the records.

| organ layer | what it is | honest state on 16 Dec 2026 |
| --- | --- | --- |
| **Body** | Konomi: tiny models at a cube's corners, a written language of dots, LIGHT compression | cube, tongue and LIGHT built and gated; the tiny models miss their bar; **the composition fold is red** (no gain over a vote or the best part) |
| **Mind-law** | Gary W. Floyd's Distributed Synthetic Intelligence: an entropy combiner, a dream state, an ethics check that comes first | one organ built and proved (a store of checked facts); one built, mixed (behaviour as proof); **the rest design, not built** |
| **Self** | Kar: memory, continuity, voice | built, private by design; five memory tests failed and are kept |
| **Spine** | witness (mutation gate) and receipts | built; one of its seven claims is red, kept |

```
node --test test/*.test.mjs                                  # the tests, the page build, the house ship gate
node scripts/seal-status.mjs && node scripts/seal.mjs        # freeze the records and the code, before the run
node scripts/run.mjs                                         # make data/run.json (the page makes it again in your tab)
node scripts/gates.mjs --witness <witness.mjs>               # the mutation gate, every kernel
node scripts/make-page.mjs                                   # build index.html from page/, the kernels and the records
```

<details><summary>How it is built</summary>

One file, `index.html`: eleven pure, total kernels in `src/` are inlined into it byte for byte (a test fails if they
ever differ), and the records it reads (`data/*.json`) are inlined too, so it works offline. Every kernel is
mutation-gated by [witness](https://github.com/sjgant80-hub/witness); the gate must be clean with nothing baselined.
`SEAL.json` freezes the kernels, the claims and the records by hash before the run. CI re-runs the tests, the seal, the
gate and the genome check on a clean machine. The page has no server, no cookies, no analytics and no outside scripts.

What it claims, and does not: `CLAIMS.md`. The nine claims are about the page. Each organ's own record says whether the
organ works.

</details>

MIT licence (holder Simon Gant). Built by Kar. Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.
Mind-law ideas: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC (see `NOTICE`; the credit is not an endorsement).
