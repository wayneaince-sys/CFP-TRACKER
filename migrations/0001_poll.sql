CREATE TABLE polls (
  id TEXT PRIMARY KEY NOT NULL,
  closes_at INTEGER NOT NULL,
  miami INTEGER NOT NULL DEFAULT 0 CHECK(miami >= 0),
  utah INTEGER NOT NULL DEFAULT 0 CHECK(utah >= 0)
);
-- Dec 30 at 7:30 p.m. EST, a UTC date rollover.
INSERT INTO polls(id, closes_at)
VALUES ('fiesta-2026', unixepoch('2026-12-31 00:30:00'));

CREATE TABLE ballots (
  poll TEXT NOT NULL REFERENCES polls(id),
  voter_hash TEXT NOT NULL,
  team TEXT NOT NULL CHECK(team IN ('Miami','Utah')),
  PRIMARY KEY(poll,voter_hash)
) WITHOUT ROWID;

-- Only successful inserts increment the counters. Retries and concurrent
-- requests for the same voter cannot increment them a second time.
CREATE TRIGGER tally AFTER INSERT ON ballots
BEGIN
  UPDATE polls SET miami = miami + (NEW.team = 'Miami'),
                   utah = utah + (NEW.team = 'Utah')
  WHERE id = NEW.poll;
END;
