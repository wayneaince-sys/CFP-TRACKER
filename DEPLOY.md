# Big Sarge fan poll | Review and activation

The production Worker is big-sarge-fiesta-poll, bound to the existing big-sarge-fiesta-2026 database as DB. Do not recreate these resources. The public API is https://big-sarge-fiesta-poll.big-sarge-polls.workers.dev/v1/fiesta-2026. No Cloudflare credentials belong in this repository.

## Local preview

Use Node 22.19+ and Wrangler 4.177.0 (versions tested: Node 22.24.0, Wrangler 4.177.0). Run from the extracted project root in an isolated development environment. The included zero database ID is local only.

1. Run `wrangler d1 migrations apply DB --local` and then `wrangler dev --local --ip 127.0.0.1 --port 8787`.
2. In another terminal at the project root run `python3 -m http.server 8102 --bind 127.0.0.1`. Open http://127.0.0.1:8102/ and http://localhost:8102/ for separate browser storage against the same database. Never expose this development server to the network.
3. On a disposable local database before kickoff run `node test/poll.mjs`. This adds one ballot per team. To simulate closing, run `wrangler d1 execute DB --local --command "UPDATE polls SET closes_at=unixepoch()-1"` then `node test/poll.mjs --closed`. Do not run test modifications against production. Restore local time with `wrangler d1 execute DB --local --command "UPDATE polls SET closes_at=1798677000"`.

## Fresh deployment reference only (not for updating the existing poll)

1. Select the approved Cloudflare account and review plan limits. Use Wrangler login on a trusted device. Confirm the account and that the Worker name and rate-limit namespace are unused. Do not overwrite an existing service. The production frontend origin is https://wayneaince-sys.github.io.
2. Run `wrangler d1 create big-sarge-fiesta-2026`. Decline automatic config edits. Copy wrangler.toml to wrangler.production.toml, replace the zero ID with the returned database ID and verify the binding is DB. Keep production config out of Git.
3. Run `wrangler d1 migrations apply DB --remote --config wrangler.production.toml`. Confirm the new empty poll is the target. Then run `wrangler deploy --config wrangler.production.toml`.
4. Check the returned HTTPS Worker URL with GET /v1/fiesta-2026. Verify poll = fiesta-2026, Miami = Utah = total = 0 and closesAt = 1798677000. No production test votes. Check OPTIONS from the GitHub Pages origin. If deploying after kickoff, expect read-only results.
5. In poll.js set the production string to the confirmed Worker origin (HTTPS, no path or trailing slash). Test against a separate staging database for any write checks. Verify current main has not diverged. Only after authorization, publish the frontend and check https://wayneaince-sys.github.io/CFP-TRACKER/ on mobile and desktop. Existing local picks do not become public votes.
6. To roll back the UI, restore the previous index.html via a reviewed revert. Retain D1 for the results. Do not delete or recreate it to resolve a frontend issue.

## Operations and limits

The eligibility check runs inside the SQL insert, using the database clock. The first accepted choice wins. A database trigger increments only its team's counter. The results endpoint reads one row rather than scanning all ballots. The Worker does not log ballot bodies. The rate limit is 30 submissions per minute per connecting IP per Cloudflare location, not a guarantee against organized manipulation. This is an informal fan poll. Monitor Workers and D1 usage before heavy traffic. Read requests scale with the number of visible pages. Consider additional bot protection for larger campaigns.

An optional public archive can contain only the aggregate snapshot. From an empty folder run `node /path/to/tools/export.mjs https://YOUR-WORKER.workers.dev/v1/fiesta-2026` with the real URL. Review votes.json before committing it. It will not overwrite an existing file. No scheduled commits or publishing are enabled. Keep ballots and database backups private.

Cloudflare references: https://developers.cloudflare.com/d1/best-practices/local-development/ and https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
