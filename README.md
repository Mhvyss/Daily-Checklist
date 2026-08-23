# Milan's Day Sheet

A single page that says what to do today across school, the college-advisory
track, and the beat-production side.

## What's here

```
src/engine.js      the date engine — one source of truth, no DOM, no I/O
src/page.html      the page; build.js inlines engine.js into it
build.js           src/page.html + src/engine.js → dist/checklist.html
verify.js          Node simulation across dates (927 assertions)
browser-verify.js  drives dist/checklist.html in Chromium with a fake clock
```

Build and check:

```
node build.js && node verify.js && node browser-verify.js
```

## How the day is computed

`ENGINE.buildDay(iso)` is pure: same date in, same day out. It takes no
account of when it is called, which is what makes it testable. The page calls
it with the viewer's local calendar date on every render.

- **Non-negotiables** — always four, every date, no conditions.
- **Weekly remake** — the week runs Monday→Sunday. `daysLeft` counts down to
  Sunday, the state goes `on-track → tight → due-today`, and a Monday starts a
  new `weekOf`, which is what makes the item reset.
- **Project steps** — each project holds a list of `{date, text}` back-planned
  from its deadline. A step appears on its own date and nowhere else.
- **Roster** — two buckets that never merge:
  1. DMed ≥7 days ago, no reply, no follow-up sent.
  2. Replied and promised something, then ≥7 days of silence.
- **Overrides** — logging an action writes `followUpSent[name]` or
  `nudged[name]`. A sent follow-up removes someone permanently; a nudge
  restarts their 7-day clock. Without this the buckets never drain.
- **Daily cap** — at most 8 roster actions surface per day, ranked by tier then
  reach then staleness. The rest are listed as queued.

## Live data

The page declares the `mcp` capability and re-reads Gmail, Google Calendar and
Google Drive with the viewer's own credentials on open, then every 10 minutes.
Each source degrades on its own: a failure annotates that source's chip and
keeps the last good data, except on an authorization denial, where the data is
retracted rather than shown stale. With no MCP at all the page runs off the
baked snapshot and says so.

Instagram, Discord, TikTok and SoundCloud have no connector and are **not**
swept. The page carries an explicit unverified lane rather than implying
otherwise.

## Storage

Ticks and logged follow-ups live in `localStorage` under `milan-daysheet-v1`,
private to the browser. Every read and write is wrapped, so a private window
or blocked storage degrades to a working page without persistence.

## Keeping up with change

Three layers, weakest to strongest.

**1. Live re-read (automatic, every open).** Calendar, roster sheet and unread
mail are re-read through the `mcp` capability. This keeps *data* current. It
cannot notice a new project.

**2. Sweep everything now (a button).** Re-reads all four reachable sources
and diffs them against the ladder:

- The newest `Meeting Recap` from Dennis is parsed for its "Milan's Action
  Items" block. Each item is matched against `PLANNED` in `src/engine.js`.
  Anything unmatched is surfaced as work the planner has never seen.
- The Op-Ed doc is re-counted and its comment threads read. Draft three inside
  the ~1,200 target, a non-empty personal-essay section, or zero open notes
  each count as evidence that planned work is finished. Evidence marks that
  project's steps done in place, with the reason, and sinks them below live
  work.

The sweep reports; it does not re-plan. Writing a new back-planned ladder
needs a model.

**3. Morning re-plan (a Routine).** A scheduled Claude session re-sweeps, turns
new action items into new projects with daily steps, re-anchors any ladder
that has fallen into the past, drops finished work, and republishes to the
same artifact URL. It runs `verify.js` and `browser-verify.js` first and
refuses to publish if either fails — a stale page beats a broken one.

### Adding a project by hand

Append to `DATA.projects` in `src/engine.js`:

```js
{
  id: "regeneron",
  name: "Regeneron entry",
  deadline: "2026-10-15",
  deadlineLabel: "Submission closes Oct 15",
  why: "Why this matters and where it came from.",
  steps: [
    { date: "2026-09-01", text: "One sitting's worth of work.", mins: 30 },
  ]
}
```

Then add a pattern to `PLANNED` so future sweeps recognise it as covered.
Order matters — specific patterns before general ones, which is why
`/personal essay/` is tested before `/op-?ed/`.

Run `node build.js && node verify.js && node browser-verify.js` before
publishing.
