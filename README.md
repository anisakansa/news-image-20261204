[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/anisakansa/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/anisakansa/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

# The World in One Day — Friday 4 December 2026

One image that sums up the world's news of Friday 4 December 2026:
a front page with 6 illustrated lead stories, a by-the-numbers strip,
a region bar, a 10-story index, and an honest date check.

- **Lead:** Russian strike hits a Kyiv shopping mall (4 killed, third
  straight day of daytime strikes) · Sara Duterte takes the stand at her
  impeachment trial in Manila · Nvidia chief Jensen Huang grilled by the
  US Senate over China chips.
- **Also:** record El Niño, India's parliament bills, Bitcoin below
  $2 trillion — plus Türkiye's 5.5 quake, the UAE quitting the Sudan
  Quad, the UN's $2.8bn Horn of Africa appeal, and more.

Every story was verified against wire reports (Reuters, AP, BBC, UN News,
AFAD). Research notes:
[`news-image-20261204-research.md`](../tools/makefun/news-image-20261204-research.md)
in the coordinator's workspace.

## Run

```sh
node main.ts   # writes entry.png to $MAKEFUN_OUTPUT_DIR (default /output)
```

Pure Node 22 stdlib — no network, no clock, no randomness. Two runs
produce byte-identical output (1024×1024 PNG, ~18 KB).

## License

MIT — see [LICENSE](LICENSE).
