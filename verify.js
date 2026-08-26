#!/usr/bin/env node
/* Simulates the shipped engine across a range of dates and asserts the
 * behaviour the checklist promises. Exercises src/engine.js — the exact
 * file build.js inlines into the published page. */

const E = require("./src/engine.js");
const { addDays, daysBetween, dow } = E.util;

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { pass++; }
  else { fail++; failures.push(name + (detail ? "  → " + detail : "")); }
}
function section(t) { console.log("\n\x1b[1m" + t + "\x1b[0m"); }

const START = "2026-08-22";
const DAYS = 17; // Aug 22 → Sep 7
const days = [];
for (let i = 0; i < DAYS; i++) days.push(addDays(START, i));

const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ── 1. The four non-negotiables appear every single day ─────────────── */
section("1. Non-negotiables appear every day");
days.forEach(d => {
  const day = E.buildDay(d);
  check(`${d} has 4 non-negotiables`, day.nonNegotiables.length === 4,
    `got ${day.nonNegotiables.length}`);
  ["math", "violin", "read", "post"].forEach(id =>
    check(`${d} includes ${id}`, day.nonNegotiables.some(n => n.id === id)));
});
console.log(`   4 items × ${DAYS} days confirmed present.`);

/* ── 2. Weekly remake: due Sunday, rolls over Monday ─────────────────── */
section("2. Weekly remake rolls over on Monday");
console.log("   date        dow  weekOf      due         left  status");
days.forEach(d => {
  const w = E.buildDay(d).weekly;
  console.log(`   ${d}  ${DOWS[dow(d)]}  ${w.weekOf}  ${w.dueDate}  ${String(w.daysLeft).padStart(4)}  ${w.status}`);
  check(`${d} remake present`, w && w.id === "remake");
  check(`${d} due-today iff Sunday`, (w.status === "due-today") === (dow(d) === 0),
    `dow=${DOWS[dow(d)]} status=${w.status}`);
  check(`${d} dueDate is a Sunday`, dow(w.dueDate) === 0);
  check(`${d} weekOf is a Monday`, dow(w.weekOf) === 1);
  check(`${d} daysLeft matches`, w.daysLeft === daysBetween(d, w.dueDate));
});
// The rollover itself: Sunday Aug 23 → Monday Aug 24
const sun = E.buildDay("2026-08-23").weekly;
const mon = E.buildDay("2026-08-24").weekly;
check("Sun Aug 23 is due-today", sun.status === "due-today", sun.status);
check("Mon Aug 24 resets to a new week", mon.weekOf !== sun.weekOf,
  `${sun.weekOf} → ${mon.weekOf}`);
check("Mon Aug 24 has a full 6 days left", mon.daysLeft === 6, String(mon.daysLeft));
check("Mon Aug 24 is back on-track", mon.status === "on-track", mon.status);
console.log(`   Rollover: week ${sun.weekOf} (due ${sun.dueDate}, DUE TODAY)` +
  ` → week ${mon.weekOf} (due ${mon.dueDate}, 6 days left).`);

/* ── 3. Project steps land on exactly their own date ─────────────────── */
section("3. Each project step appears only on its own date");
// Held projects deliberately produce no daily step — section 9 covers them.
const allSteps = [];
E.DATA.projects.filter(p => !p.onHold).forEach(p => p.steps.forEach(s =>
  allSteps.push({ project: p.name, id: p.id, date: s.date, text: s.text })));
const heldIds = E.DATA.projects.filter(p => p.onHold).map(p => p.id);

allSteps.forEach(s => {
  const onDay = E.buildDay(s.date).steps;
  check(`${s.date} shows step for ${s.id}`,
    onDay.some(x => x.projectId === s.id && x.text === s.text),
    `${s.project} step missing on its own date`);
  const dayBefore = E.buildDay(addDays(s.date, -1)).steps;
  check(`${s.date} step absent the day before`,
    !dayBefore.some(x => x.text === s.text));
  const dayAfter = E.buildDay(addDays(s.date, 1)).steps;
  check(`${s.date} step absent the day after`,
    !dayAfter.some(x => x.text === s.text));
});
console.log(`   ${allSteps.length} steps across ${E.DATA.projects.length - heldIds.length} active projects, each on exactly one day.` +
  (heldIds.length ? `  (${heldIds.length} held: ${heldIds.join(", ")})` : ""));

section("   Per-day step load (must stay finishable in one sitting)");
days.forEach(d => {
  const day = E.buildDay(d);
  const names = day.steps.map(s => s.projectId).join(", ") || "—";
  const h = (day.estimatedMinutes / 60).toFixed(1);
  console.log(`   ${d} ${DOWS[dow(d)]}  steps=${day.steps.length}  roster=${day.roster.shown.length}/${day.roster.total}  est=${h}h  [${names}]`);
  check(`${d} has at most 3 project steps`, day.steps.length <= 3,
    `${day.steps.length} steps`);
  check(`${d} roster ask capped`, day.roster.shown.length <= E.MAX_ROSTER_ACTIONS_PER_DAY);
  check(`${d} queued accounting is exact`,
    day.roster.shown.length + day.roster.queued.length === day.roster.total);
});

/* ── 4. Roster buckets flip on the right dates ───────────────────────── */
section("4. Roster follow-up rules fire on the 7th day, not before");

function inB1(d, name) { return E.bucketOne(d).some(x => x.artist.name === name); }
function inB2(d, name) { return E.bucketTwo(d).some(x => x.artist.name === name); }

// traykay! replied 2026-08-15 → nudge due 2026-08-22
check("traykay! not nudged on Aug 21", !inB2("2026-08-21", "traykay!"));
check("traykay! nudged on Aug 22 (day 7)", inB2("2026-08-22", "traykay!"));
// SNappz replied 2026-08-16 → nudge due 2026-08-23
check("SNappz not nudged on Aug 22", !inB2("2026-08-22", "SNappz"));
check("SNappz nudged on Aug 23 (day 7)", inB2("2026-08-23", "SNappz"));
// lyn replied 2026-08-13 → already overdue on Aug 22
check("lyn already overdue Aug 22", inB2("2026-08-22", "lyn"));
// The Aug 17 cohort → follow-up due Aug 24
check("Aug 17 cohort silent on Aug 23", !inB1("2026-08-23", "neek"));
check("Aug 17 cohort fires on Aug 24", inB1("2026-08-24", "neek"));
check("Mxdboi nudge fires Aug 24", inB2("2026-08-24", "Mxdboi"));
check("6ixteen nudge fires Aug 24", inB2("2026-08-24", "6ixteen"));
// Rows with no DM date can never enter a bucket
days.forEach(d => {
  check(`${d} Chaes excluded (no DM date)`, !inB1(d, "Chaes") && !inB2(d, "Chaes"));
  check(`${d} Cristal Ventura excluded (no DM date)`, !inB1(d, "Cristal Ventura") && !inB2(d, "Cristal Ventura"));
});
// Buckets must never merge
days.forEach(d => {
  const b1 = E.bucketOne(d).map(x => x.artist.name);
  const b2 = E.bucketTwo(d).map(x => x.artist.name);
  check(`${d} buckets disjoint`, !b1.some(n => b2.includes(n)),
    `overlap: ${b1.filter(n => b2.includes(n)).join(",")}`);
});
// Every bucket member is genuinely >= 7 days stale
days.forEach(d => {
  E.bucketOne(d).forEach(x => check(`${d} ${x.artist.name} b1 >= 7d`, x.days >= 7, `${x.days}d`));
  E.bucketTwo(d).forEach(x => check(`${d} ${x.artist.name} b2 >= 7d`, x.days >= 7, `${x.days}d`));
});

section("   Bucket sizes day by day");
console.log("   date        dow  followUp  nudge  total  (new entrants)");
let prev = new Set();
days.forEach(d => {
  const b1 = E.bucketOne(d), b2 = E.bucketTwo(d);
  const now = new Set([...b1, ...b2].map(x => x.artist.name));
  const added = [...now].filter(n => !prev.has(n));
  console.log(`   ${d}  ${DOWS[dow(d)]}  ${String(b1.length).padStart(8)}  ${String(b2.length).padStart(5)}  ${String(now.size).padStart(5)}  ${added.length ? "+" + added.join(", ") : ""}`);
  prev = now;
});

/* ── 5. Quota accounting ─────────────────────────────────────────────── */
section("5. Weekly DM quota");
check("Week of Aug 17 counts 20 DMs", E.dmsThisWeek("2026-08-22") === 20,
  String(E.dmsThisWeek("2026-08-22")));
check("Quota warning fires while spent", E.buildDay("2026-08-22").warnings.some(w => w.id === "quota"));
check("Week of Aug 24 starts clean", E.dmsThisWeek("2026-08-24") === 0,
  String(E.dmsThisWeek("2026-08-24")));
check("Quota warning clears next week", !E.buildDay("2026-08-24").warnings.some(w => w.id === "quota"));
console.log(`   Week of Aug 17: ${E.dmsThisWeek("2026-08-22")}/20 used → warning on.`);
console.log(`   Week of Aug 24: ${E.dmsThisWeek("2026-08-24")}/20 used → warning off.`);

/* ── 6. Staleness warnings fire when they should ─────────────────────── */
section("6. Staleness / conflict warnings");
const d22 = E.buildDay("2026-08-22");
check("Aug 22 has no snapshot-age warning (snapshot is today)",
  !d22.warnings.some(w => w.id === "snapshot-age"));
// Snapshot is 2026-08-26, so Aug 28 is 2 days old (medium) and Aug 29 is 3 (high).
const d25 = E.buildDay("2026-08-28");
const age = d25.warnings.find(w => w.id === "snapshot-age");
check("Aug 28 warns the sweep is 2 days old", !!age && age.level === "medium",
  age ? age.level : "missing");
const age26 = E.buildDay("2026-08-29").warnings.find(w => w.id === "snapshot-age");
check("Aug 29 escalates the stale sweep to high", !!age26 && age26.level === "high",
  age26 ? age26.level : "missing");
check("Live mode suppresses the snapshot-age warning",
  !E.buildDay("2026-08-28", { live: true }).warnings.some(w => w.id === "snapshot-age"));

// Both invites have since been answered, so nothing should nag about them.
const anyRsvp = d => E.buildDay(d).warnings.filter(x => x.id.startsWith("rsvp-")).length;
check("no RSVP nag once the invites are answered", anyRsvp("2026-08-23") === 0,
  String(anyRsvp("2026-08-23")));
check("still none later in the week", anyRsvp("2026-08-26") === 0, String(anyRsvp("2026-08-26")));
console.log(`   Both invites answered — 0 RSVP warnings on Aug 23 and Aug 26.`);

// The escalation logic itself still needs cover, so drive it with a temporary
// unanswered invite and put the calendar back afterwards.
{
  const saved = E.DATA.calendar.slice();
  E.DATA.calendar.push({ date: "2026-08-30", time: "4:00pm", title: "TEST invite", rsvp: "needsAction" });
  const lvl = d => {
    const w = E.buildDay(d).warnings.find(x => x.id.startsWith("rsvp-2026-08-30"));
    return w ? w.level : null;
  };
  check("an unanswered invite 5 days out is medium", lvl("2026-08-25") === "medium", String(lvl("2026-08-25")));
  check("it escalates to high at 2 days out", lvl("2026-08-28") === "high", String(lvl("2026-08-28")));
  check("and disappears once the event has passed", lvl("2026-08-31") === null, String(lvl("2026-08-31")));
  E.DATA.calendar.length = 0; saved.forEach(e => E.DATA.calendar.push(e));
  check("calendar restored after the probe",
    !E.DATA.calendar.some(e => e.title === "TEST invite"));
  console.log(`   Escalation still works: 5d medium → 2d high → past, gone.`);
}

// Ticket conflict fires while the show is ahead and disappears once it is past.
// The LAIVY show (Aug 23) has now dropped out of the live calendar window, so
// drive the same logic with a temporary sold-ticket event and restore after.
{
  const saved = E.DATA.calendar.slice();
  E.DATA.calendar.push({ date: "2026-08-30", time: "8:00pm", title: "TEST sold show", rsvp: null, conflict: "ticketSold" });
  const has = d => E.buildDay(d).warnings.some(w => w.id === "conflict-2026-08-30");
  check("sold-ticket conflict shows while the show is ahead", has("2026-08-28"));
  check("sold-ticket conflict shows on the day itself", has("2026-08-30"));
  check("sold-ticket conflict gone once the show is past", !has("2026-08-31"));
  E.DATA.calendar.length = 0; saved.forEach(e => E.DATA.calendar.push(e));
  check("calendar restored after the conflict probe",
    !E.DATA.calendar.some(e => e.title === "TEST sold show"));
}

// Roster spike warning on the Aug 24 cliff
check("Roster spike warning on Aug 24", E.buildDay("2026-08-24").warnings.some(w => w.id === "roster-spike"));
// Aug 22 already carries 10 actions, which is over the 8/day cap, so the
// spike warning is correct there too. Aug 21 is the last quiet day.
check("No roster spike on Aug 21", !E.buildDay("2026-08-21").warnings.some(w => w.id === "roster-spike"));

// Remake escalation
check("Sunday remake warning is high", E.buildDay("2026-08-23").warnings.find(w => w.id === "remake").level === "high");
check("Monday has no remake warning", !E.buildDay("2026-08-24").warnings.some(w => w.id === "remake"));

section("   Warning matrix");
console.log("   date        " + ["snapshot-age", "quota", "roster-spike", "remake", "sheet-lag"].join("  "));
days.forEach(d => {
  const ids = new Set(E.buildDay(d).warnings.map(w => w.id));
  const row = ["snapshot-age", "quota", "roster-spike", "remake", "sheet-lag"]
    .map((k, i) => (ids.has(k) ? "✓" : "·").padEnd([12, 5, 12, 6, 9][i]));
  console.log(`   ${d}  ${row.join("  ")}`);
});

/* ── 6b. The list actually drains as you work it ─────────────────────── */
section("6b. Working the list drains it (8 actions/day, starting Aug 22)");
{
  const ov = { followUpSent: {}, nudged: {} };
  console.log("   date        dow  due  worked  remaining");
  let sawPeak = false, sawZero = false, peak = 0;
  for (let i = 0; i < 24; i++) {
    const d = addDays(START, i);
    const day = E.buildDay(d, { overrides: ov });
    const due = day.roster.total;
    peak = Math.max(peak, due);
    if (due >= 20) sawPeak = true;
    // Work the top 8 the page would show.
    day.roster.shown.forEach(x => {
      if (x.kind === "follow-up") ov.followUpSent[x.artist.name] = d;
      else ov.nudged[x.artist.name] = d;
    });
    const after = E.buildDay(d, { overrides: ov }).roster.total;
    console.log(`   ${d}  ${DOWS[dow(d)]}  ${String(due).padStart(3)}  ${String(day.roster.shown.length).padStart(6)}  ${String(after).padStart(9)}`);
    check(`${d} working the list reduces what is due`,
      day.roster.shown.length === 0 || after < due, `${due} → ${after}`);
    if (after === 0) sawZero = true;
  }
  check("Backlog peaks above 20 after the Aug 24 cliff", sawPeak, `peak ${peak}`);
  check("Backlog reaches zero if worked daily", sawZero,
    "queue never empties — the page would become wallpaper");
  console.log(`   Peak backlog ${peak}; reaches zero when worked at 8/day.`);

  // A nudge restarts the 7-day clock rather than deleting the obligation.
  const ov2 = { followUpSent: {}, nudged: { lyn: "2026-08-22" } };
  check("Nudged artist leaves the list immediately",
    !E.bucketTwo("2026-08-23", ov2).some(x => x.artist.name === "lyn"));
  check("Nudged artist stays gone on day 6",
    !E.bucketTwo("2026-08-28", ov2).some(x => x.artist.name === "lyn"));
  check("Nudged artist returns on day 7",
    E.bucketTwo("2026-08-29", ov2).some(x => x.artist.name === "lyn"));
  console.log("   Nudging lyn on Aug 22 clears them until Aug 29, then they return.");

  // A sent follow-up is permanent.
  const ov3 = { followUpSent: { neek: "2026-08-24" }, nudged: {} };
  check("Follow-up sent removes from bucket 1 permanently",
    !E.bucketOne("2026-09-30", ov3).some(x => x.artist.name === "neek"));
}

/* ── 7. Determinism ──────────────────────────────────────────────────── */
section("7. Determinism");
days.forEach(d => {
  const a = JSON.stringify(E.buildDay(d));
  const b = JSON.stringify(E.buildDay(d));
  check(`${d} buildDay is pure`, a === b);
});
console.log("   Repeated calls for the same date return byte-identical output.");

/* ── 8. Recap drift detection ────────────────────────────────────────── */
section("8. Reading new action items out of a Dennis recap");
{
  const real = `Hi Milan,

*Milan's Action Items: *

   - *Confirm* your PSAT date with your school administration
   - *Complete* a benchmark PSAT practice test so I can pair you with the
   right tutor
   - *Reach out t*o Muhlenberg Library to follow up on the fireside chat
   application process
   - *Draft *an outline for the children's book presentation
   - *Get certified* on Schoolhouse — complete LEADS training and the
   course challenge for Algebra 1 and Geometry
   - *Work with* Brenna to cut draft two down to ~1,200 words in a new
   draft three (keep the longer version intact)
   - *Start *your personal essay draft, branching off from the op-ed
   material

*Dennis' Action Items: *

   - *Generate* your ScoreSmart account and send login details
   - *Pair you* with a PSAT tutor (likely Prescott) once benchmark results
   are in
`;
  const items = E.parseActionItems(real);
  check("finds all 7 of Milan's items", items.length === 7, String(items.length));
  check("does not leak Dennis's items",
    !items.some(t => /ScoreSmart account|Pair you/.test(t)), items.join(" | "));
  check("rejoins bullets wrapped across lines",
    items.some(t => /practice test so I can pair you with the right tutor/.test(t)));

  const cls = E.classifyActionItems(items);
  check("every current item maps to a planned project", cls.unknown.length === 0,
    cls.unknown.map(u => u.text).join(" | "));
  check("all 6 distinct projects are covered",
    new Set(cls.known.map(k => k.project)).size === 6,
    [...new Set(cls.known.map(k => k.project))].join(","));
  check("personal essay maps to essay, not op-ed",
    cls.known.some(k => k.project === "essay" && /personal essay/i.test(k.text)),
    JSON.stringify(cls.known.filter(k => /personal essay/i.test(k.text))));
  console.log(`   Real 8/20 recap → ${items.length} items, all ${new Set(cls.known.map(k=>k.project)).size} projects matched, 0 unrecognised.`);

  // A future recap carrying work the ladder has never seen.
  const future = `*Milan's Action Items: *

   - *Register* for the Regeneron science competition before the October
   deadline
   - *Confirm* your PSAT date with your school administration
   - *Book* a campus tour at Columbia for the fall

*Dennis' Action Items: *
   - *Send* the Regeneron handbook
`;
  const f = E.classifyActionItems(E.parseActionItems(future));
  check("future recap flags 2 unseen items", f.unknown.length === 2,
    f.unknown.map(u => u.text).join(" | "));
  check("future recap still recognises the known one", f.known.length === 1);
  console.log(`   Future recap → 1 known, 2 new: ${f.unknown.map(u => u.text.slice(0, 34)).join(" / ")}`);

  check("empty body is safe", E.parseActionItems("").length === 0);
  check("null body is safe", E.parseActionItems(null).length === 0);
  check("body with no action block is safe",
    E.parseActionItems("Hi Milan, great session. Dennis").length === 0);
  check("a recap with only Dennis's items yields nothing for Milan",
    E.parseActionItems("*Dennis' Action Items: *\n   - *Send* the handbook\n").length === 0);
}

/* ── 9. Projects on hold ─────────────────────────────────────────────── */
section("9. A held project asks for nothing but does not disappear");
{
  const held = E.heldProjects("2026-08-23");
  check("schoolhouse is the held project", held.length === 1 && held[0].id === "schoolhouse",
    JSON.stringify(held.map(h => h.id)));
  check("it records who it is waiting on", held[0].waitingOn === "Dennis", held[0].waitingOn);

  // No daily step, on any date, for as long as it is held.
  const heldSteps = [];
  for (let i = 0; i < 20; i++) {
    const d = addDays("2026-08-22", i);
    E.buildDay(d).steps.forEach(s => { if (s.projectId === "schoolhouse") heldSteps.push(d); });
  }
  check("no schoolhouse step appears on any day while held", heldSteps.length === 0,
    heldSteps.join(", "));

  // Its steps are still on the ladder, so the work is not lost.
  const lad = E.ladder("2026-08-23");
  const sh = lad.find(p => p.id === "schoolhouse");
  check("schoolhouse is still on the ladder", !!sh);
  check("its 5 steps are still written down", sh.steps.length === 5, String(sh.steps.length));
  check("the ladder marks it held", !!sh.onHold && sh.onHold.waitingOn === "Dennis");

  // Other projects are untouched.
  // Aug 26 is the re-anchored day that carries live steps (psat, library, dialogues).
  const otherSteps = E.buildDay("2026-08-26").steps.map(s => s.projectId);
  check("other projects still produce steps", otherSteps.length > 0, JSON.stringify(otherSteps));
  check("schoolhouse is not among them", !otherSteps.includes("schoolhouse"));

  // It is visible as a warning, and escalates if Dennis never answers.
  const lvl = d => {
    const w = E.buildDay(d).warnings.find(x => x.id === "hold-schoolhouse");
    return w ? w.level : null;
  };
  check("held project is flagged from day one", lvl("2026-08-23") === "low", String(lvl("2026-08-23")));
  check("still low after 3 days", lvl("2026-08-26") === "low", String(lvl("2026-08-26")));
  check("escalates to medium after 4 days of silence", lvl("2026-08-27") === "medium",
    String(lvl("2026-08-27")));
  check("stays escalated", lvl("2026-09-05") === "medium", String(lvl("2026-09-05")));
  const w = E.buildDay("2026-08-29").warnings.find(x => x.id === "hold-schoolhouse");
  check("the nudge says how long it has been", /6 days with no answer/.test(w.body), w.body);
  console.log(`   Aug 23 ${lvl("2026-08-23")} → Aug 26 ${lvl("2026-08-26")} → Aug 27 ${lvl("2026-08-27")} (chase it)`);

  // The day gets lighter, not heavier.
  const load = d => E.buildDay(d).estimatedMinutes;
  console.log(`   Aug 23 load ${(load("2026-08-23")/60).toFixed(1)}h · Aug 25 ${(load("2026-08-25")/60).toFixed(1)}h · Aug 28 ${(load("2026-08-28")/60).toFixed(1)}h`);
  check("held work is not counted in the day's estimate",
    load("2026-08-25") < 4.4 * 60, String(load("2026-08-25")));

  // A recap mentioning Schoolhouse must still map to it, not spawn a duplicate.
  const cls = E.classifyActionItems(["Get certified on Schoolhouse — complete LEADS training"]);
  check("a new Schoolhouse action item still maps to the held project",
    cls.known.length === 1 && cls.known[0].project === "schoolhouse",
    JSON.stringify(cls));
}

/* ── result ──────────────────────────────────────────────────────────── */
console.log("\n" + "─".repeat(64));
if (fail) {
  console.log(`\x1b[31mFAILED\x1b[0m  ${pass} passed, ${fail} failed`);
  failures.slice(0, 40).forEach(f => console.log("   ✗ " + f));
  process.exit(1);
} else {
  console.log(`\x1b[32mALL PASSED\x1b[0m  ${pass} assertions across ${DAYS} simulated days`);
}
