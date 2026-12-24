# Big Sarge CFP Tracker | 2026 Vrbo Fiesta Bowl

Review build: GitHub Pages frontend plus a Cloudflare Worker and D1 fan poll. Opening index.html directly previews the design with voting disabled. For a working local poll, see DEPLOY.md. Do not replace the live page until the Worker is provisioned and the public endpoint configured.

## Review notes

This is a Dec. 24 snapshot. Check the official CFP availability report and refresh the moneyline before release. Expected starters are not game-day clearances. The estimate is the normalized moneyline, not a proprietary forecast or poll result.

The chart reads shared totals from D1 every 15 seconds while visible. Each vote sends a random browser identifier and a team. D1 stores the poll-scoped hash and team, not the raw identifier or IP. The Worker uses the connecting IP for short-lived rate limiting. One stored browser identifier gets one counted pick, not a verified person. Clearing storage or switching devices can allow another vote. Old browser-only picks are not migrated. The market projection remains independent.

## Reporting

- Matchup, prices, passing lines and availability roundup: https://www.koogaprops.com/college-football/fiesta-bowl
- Miami totals: https://cfbstats.com/2026/team/415/index.html
- Utah totals: https://cfbstats.com/2026/team/732/index.html
- Quarterbacks: https://www.newsday.com/beta/sports/college/college-football/fiesta-bowl-miami-utah-s48363
- Miami backs: https://www.local10.com/sports/local/2026/12/21/mario-cristobal-provides-injury-update-on-rbs-javian-mallory-mark-fletcher-jr-ahead-of-fiesta-bowl/
- Utah running back: https://www.sltrib.com/sports/utah-utes/2026/12/19/utah-footballs-wayshawn-parker/

## Artwork

Tank and F15 header images adapted from https://github.com/wayneaince-sys/big-sarge-nfl. Google Fonts Oswald and Russo One licenses are included. Team marks are their owners’ property, from https://a.espncdn.com/i/teamlogos/ncaa/500/2390.png and https://a.espncdn.com/i/teamlogos/ncaa/500/254.png.
