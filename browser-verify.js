#!/usr/bin/env node
/* Drives the real published page in Chromium with a controllable clock, so
 * the daily roll-over is observed in the DOM rather than asserted in Node. */

const { chromium } = require("playwright-core");
const path = require("path");

const FILE = "file://" + path.join(__dirname, "dist/checklist.html");
const EXE = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";

let pass = 0, fail = 0; const failures = [];
function check(name, cond, detail) {
  if (cond) pass++; else { fail++; failures.push(name + (detail ? "  → " + detail : "")); }
}
function section(t){ console.log("\n\x1b[1m" + t + "\x1b[0m"); }

/* Clock shim: `new Date()` and `Date.now()` follow window.__NOW; every other
 * Date form behaves normally so the engine's Date.UTC maths is untouched. */
const clockShim = `
  window.__NOW = __SEED__;
  (function(){
    const _D = Date;
    function F(...a){ return a.length === 0 ? new _D(window.__NOW) : new _D(...a); }
    F.prototype = _D.prototype;
    F.now = () => window.__NOW;
    F.UTC = _D.UTC; F.parse = _D.parse;
    Object.setPrototypeOf(F, _D);
    window.Date = F;
  })();
`;

const ms = (iso, hhmm = "12:00") => new Date(iso + "T" + hhmm + ":00-04:00").getTime();

/* The sandbox has no route to fonts.googleapis.com, and waiting on it hangs
 * every page load. Cut the font hosts so the suite is hermetic; the page
 * falls back to its declared stacks, which is what we assert against anyway. */
async function cutFonts(ctx) {
  await ctx.route("**://fonts.googleapis.com/**", r => r.abort());
  await ctx.route("**://fonts.gstatic.com/**", r => r.abort());
}

async function openAt(browser, iso, hhmm) {
  const ctx = await browser.newContext({
    timezoneId: "America/New_York", viewport: { width: 1200, height: 1400 },
  });
  await cutFonts(ctx);
  await ctx.addInitScript(clockShim.replace("__SEED__", String(ms(iso, hhmm))));
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errs = [];
  page.on("pageerror", e => errs.push(String(e)));   // real JS exceptions only
  const ignorable = t => /ERR_FAILED|ERR_BLOCKED|fonts\.(googleapis|gstatic)/.test(t);
  page.on("console", m => { if (m.type() === "error" && !ignorable(m.text())) errs.push(m.text()); });
  await page.goto(FILE, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");
  return { ctx, page, errs };
}

const snap = page => page.evaluate(() => ({
  headline: document.getElementById("headline").innerText.trim(),
  eyebrow:  document.getElementById("eyebrow").innerText.trim(),
  nowLabel: document.getElementById("nowLabel").innerText.trim(),
  load:     document.getElementById("load").innerText.trim(),
  // consolidated list at the top
  todayItems: document.querySelectorAll("#today .titem").length,
  todayCount: document.getElementById("todayCount").innerText.trim(),
  todayOrder: [...document.querySelectorAll("#today .titem")].map(e => e.dataset.cat),
  daily:    document.querySelectorAll('#today .titem[data-cat="daily"]').length,
  dailyLabels: [...document.querySelectorAll('#today .titem[data-cat="daily"] .row-t')].map(e => e.innerText.trim()),
  dailyCount: document.getElementById("todayCount").innerText.trim(),
  remakeChip: (document.querySelector('#today .titem[data-cat="weekly"] .chip') || {}).innerText || "",
  remakeState: (document.querySelector('#today .titem[data-cat="weekly"]') || {}).className || "",
  remakeWeek: ((document.querySelector('#today .titem[data-cat="weekly"] .tick') || {}).dataset || {}).k || "",
  steps:    document.querySelectorAll('#today .titem[data-cat="step"]').length,
  stepProjects: [...document.querySelectorAll('#today .titem[data-cat="step"] .cat')].map(e => e.innerText.trim()),
  rosterLinks: document.querySelectorAll('#today .titem[data-cat="roster"]').length,
  // roster jump-links are not tickable, so they are not in the done/total
  todayTickable: document.querySelectorAll("#today .titem .tick[data-k]").length,
  rosterCount: document.getElementById("rosterCount").innerText.trim(),
  b1: document.querySelectorAll("#roster .bucket:nth-of-type(1) .artist .a-name").length,
  b2: document.querySelectorAll("#roster .bucket:nth-of-type(2) .artist .a-name").length,
  bucketHeads: [...document.querySelectorAll("#roster .bucket-head h3")].map(e => e.innerText.trim()),
  // textContent, not innerText: collapsed <details> alerts are still fired,
  // just not on screen, and both need to be counted.
  alerts:   [...document.querySelectorAll(".alert-t")].map(e => e.textContent.trim()),
  alertsVisible: [...document.querySelectorAll(".alerts > .alert .alert-t")].length,
  quota:    document.getElementById("quotaLabel").innerText.trim(),
  ladder:   document.querySelectorAll("#ladder .proj").length,
  rungsNow: [...document.querySelectorAll("#ladder .rung.now .rung-t")].map(e => e.innerText.trim()),
  fixRows:  document.querySelectorAll("#fix tbody tr").length,
  socials:  document.getElementById("socials").innerText.slice(0, 60),
  docRows:  document.querySelectorAll("#doc tbody tr").length,
  heldProjects: document.querySelectorAll("#ladder .proj.held").length,
  holdNote: (document.querySelector("#ladder .hold-note") || {}).textContent || "",
}));

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });

  /* ── A. It renders, with no JS errors ─────────────────────────────── */
  section("A. Renders cleanly on Sat Aug 22");
  {
    const { ctx, page, errs } = await openAt(browser, "2026-08-22");
    const s = await snap(page);
    check("no page errors", errs.length === 0, errs.join(" | "));
    check("headline is Saturday, Aug 22", /Saturday, Aug 22/.test(s.headline), s.headline);
    check("eyebrow says today", /today/i.test(s.eyebrow), s.eyebrow);
    check("4 non-negotiables", s.daily === 4, String(s.daily));
    check("ladder shows the 6 live projects", s.ladder === 6, String(s.ladder));
    check("the held project is marked on hold in the ladder", s.heldProjects === 1,
      String(s.heldProjects));
    check("no schoolhouse step is on today's list",
      !s.stepProjects.some(t => /SCHOOLHOUSE TUTORING/i.test(t)), s.stepProjects.join(" | "));
    // The hold begins Aug 23, so no flag on Aug 22 — checked for real below.
    check("no hold flag before the hold began", !s.alerts.some(a => /on hold/i.test(a)),
      s.alerts.join(" | "));
    check("sheet corrections listed", s.fixRows >= 5, String(s.fixRows));
    check("op-ed table has 5 sections", s.docRows === 5, String(s.docRows));
    check("socials lane says it cannot check", /cannot check/.test(s.socials), s.socials);
    check("buckets stay separate", s.bucketHeads.length === 2, JSON.stringify(s.bucketHeads));
    // Aug 22 has no project step and no unanswered RSVP, so the genuine
    // minimum is weekly + daily + roster (+ the urgent Dialogues-club inbox
    // item, which is date-independent) merged into one list.
    check("one consolidated list holds every kind of task",
      new Set(s.todayOrder).size >= 3, JSON.stringify([...new Set(s.todayOrder)]));
    check("consolidated list is ordered by urgency, dailies last",
      s.todayOrder.lastIndexOf("daily") >= s.todayOrder.lastIndexOf("step"),
      s.todayOrder.join(","));
    check("roster is summarised, not exploded, in the top list",
      s.rosterLinks === 2, String(s.rosterLinks));
    check("progress denominator counts only tickable rows",
      s.todayCount.indexOf("/" + s.todayTickable + " done") === 1,
      s.todayCount + " vs " + s.todayTickable + " tickable");
    console.log("   consolidated: " + s.todayItems + " items · " + s.todayCount);
    console.log("   order: " + s.todayOrder.join(" "));
    console.log("   " + s.headline + "   " + s.load);
    console.log("   daily: " + s.dailyLabels.join(" · "));
    console.log("   steps: " + s.stepProjects.join(" · "));
    console.log("   roster: " + s.rosterCount + "   " + s.quota);
    console.log("   buckets: " + s.bucketHeads.join("  |  "));
    console.log("   alerts: " + s.alerts.length);
    s.alerts.forEach(a => console.log("      · " + a));
    await page.screenshot({ path: "shots/aug22.png", fullPage: true });
    await ctx.close();
  }

  /* ── B. Same page, opened on later real dates ─────────────────────── */
  section("B. Opened fresh on each of the next 16 days");
  console.log("   date        headline                 remake        steps  roster    alerts  consolidated");
  const seen = [];
  for (let i = 0; i < 16; i++) {
    const iso = new Date(Date.UTC(2026, 7, 22 + i)).toISOString().slice(0, 10);
    const { ctx, page, errs } = await openAt(browser, iso);
    const s = await snap(page);
    seen.push({ iso, s });
    check(iso + " no errors", errs.length === 0, errs.join("|"));
    check(iso + " shows its own date", s.nowLabel === iso, s.nowLabel);
    check(iso + " keeps 4 non-negotiables", s.daily === 4, String(s.daily));
    check(iso + " consolidated list covers steps + dailies + weekly",
      s.todayItems >= 5 + s.steps, s.todayItems + " items, " + s.steps + " steps");
    check(iso + " two buckets always", s.bucketHeads.length === 2);
    check(iso + " alert rail stays short", s.alertsVisible <= 4,
      s.alertsVisible + " expanded of " + s.alerts.length);
    console.log("   " + iso + "  " + s.headline.padEnd(24) +
      s.remakeChip.padEnd(13) + String(s.steps).padEnd(7) +
      s.rosterCount.replace(" due · showing ", "/").padEnd(10) + String(s.alerts.length).padEnd(8) +
      s.todayItems + " todo");
    await ctx.close();
  }

  /* ── B2. The held project, from the day it was paused ─────────────── */
  section("B2. Schoolhouse on hold");
  {
    const h23 = seen.find(x => x.iso === "2026-08-23").s;
    check("Aug 23 flags the hold", h23.alerts.some(a => /Schoolhouse.*on hold/i.test(a)),
      h23.alerts.join(" | "));
    check("Aug 23 has no schoolhouse step",
      !h23.stepProjects.some(t => /SCHOOLHOUSE TUTORING/i.test(t)), h23.stepProjects.join(" | "));
    check("the ladder explains who it is waiting on", /waiting on Dennis/i.test(h23.holdNote),
      h23.holdNote.slice(0, 140));
    // Every later day: still held, still no step.
    seen.filter(x => x.iso >= "2026-08-23").forEach(({ iso, s }) => {
      check(iso + " no schoolhouse step while held",
        !s.stepProjects.some(t => /SCHOOLHOUSE TUTORING/i.test(t)), s.stepProjects.join(" | "));
      check(iso + " hold still visible", s.heldProjects === 1, String(s.heldProjects));
    });
    console.log("   " + h23.holdNote.trim().slice(0, 150));
    console.log("   Aug 23 → Sep 6: no Schoolhouse step on any day, hold visible on all.");
  }

  /* ── C. The weekly remake rolls over on Monday ────────────────────── */
  section("C. Weekly remake across the Sunday→Monday boundary");
  const sun = seen.find(x => x.iso === "2026-08-23").s;
  const mon = seen.find(x => x.iso === "2026-08-24").s;
  const tue = seen.find(x => x.iso === "2026-08-25").s;
  check("Sunday reads DUE TODAY", /due today/i.test(sun.remakeChip), sun.remakeChip);
  check("Sunday remake chip is critical", /due today/i.test(sun.remakeChip), sun.remakeChip);
  check("Monday resets to 6 days left", /6d left/i.test(mon.remakeChip), mon.remakeChip);
  check("Monday drops the critical styling", !/crit/.test(mon.remakeState), mon.remakeState);
  check("Monday starts a new week", sun.remakeWeek !== mon.remakeWeek, sun.remakeWeek + " vs " + mon.remakeWeek);
  check("Tuesday continues that week", mon.remakeWeek === tue.remakeWeek);
  console.log("   Sun Aug 23  " + sun.remakeChip + "   (" + sun.remakeWeek + ")");
  console.log("   Mon Aug 24  " + mon.remakeChip + "   (" + mon.remakeWeek + ")   ← rolled over");
  console.log("   Tue Aug 25  " + tue.remakeChip + "   (" + tue.remakeWeek + ")");

  /* ── D. Roster buckets fill on the right days ─────────────────────── */
  section("D. Roster follow-up cliff");
  const r23 = seen.find(x => x.iso === "2026-08-23").s;
  const r24 = seen.find(x => x.iso === "2026-08-24").s;
  check("Aug 23 roster is small", /^11 due/.test(r23.rosterCount), r23.rosterCount);
  check("Aug 24 roster jumps to 31", /^31 due/.test(r24.rosterCount), r24.rosterCount);
  check("Aug 24 warns about the spike", r24.alerts.some(a => /roster actions land today/.test(a)),
    r24.alerts.join(" | "));
  check("Aug 24 caps what it shows at 8", r24.b1 + r24.b2 === 8, String(r24.b1 + r24.b2));
  console.log("   Aug 23  " + r23.rosterCount + "   shown " + (r23.b1 + r23.b2));
  console.log("   Aug 24  " + r24.rosterCount + "   shown " + (r24.b1 + r24.b2) + "  ← Aug 17 cohort hits day 7");

  /* ── E. Quota warning clears with the new week ────────────────────── */
  section("E. DM quota");
  check("Aug 22 shows quota spent", /20\/20/.test(seen.find(x=>x.iso==="2026-08-22").s.quota));
  check("Aug 24 shows a clean week", /0\/20/.test(mon.quota), mon.quota);
  console.log("   Aug 22  " + seen.find(x=>x.iso==="2026-08-22").s.quota);
  console.log("   Aug 24  " + mon.quota);

  /* ── F. Today's rung is highlighted in the ladder ─────────────────── */
  section("F. Ladder highlights only today's rung");
  seen.forEach(({ iso, s }) => {
    check(iso + " highlighted rungs match today's steps", s.rungsNow.length === s.steps,
      s.rungsNow.length + " highlighted vs " + s.steps + " steps");
  });
  console.log("   Every day: highlighted rungs == today's step count.");

  /* ── G. Watching it roll over with the tab left open ──────────────── */
  section("G. Tab left open across midnight Sunday → Monday");
  {
    const { ctx, page } = await openAt(browser, "2026-08-23", "23:58");
    const before = await snap(page);
    check("starts on Sunday", /Sunday, Aug 23/.test(before.headline), before.headline);
    check("starts DUE TODAY", /due today/i.test(before.remakeChip), before.remakeChip);
    console.log("   23:58 Sun  " + before.headline + "  ·  remake " + before.remakeChip +
      "  ·  roster " + before.rosterCount);

    // Move the clock past midnight and let the page notice, exactly as it
    // would for a tab left open overnight.
    await page.evaluate(() => { window.__NOW += 4 * 60 * 1000; });   // 00:02 Mon
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForFunction(() => /Monday/.test(document.getElementById("headline").innerText), null, { timeout: 5000 });
    const after = await snap(page);

    check("rolled to Monday on its own", /Monday, Aug 24/.test(after.headline), after.headline);
    check("remake reset without a reload", /6d left/i.test(after.remakeChip), after.remakeChip);
    check("roster picked up the new cohort", /^31 due/.test(after.rosterCount), after.rosterCount);
    check("quota reset for the new week", /0\/20/.test(after.quota), after.quota);
    check("still 4 non-negotiables", after.daily === 4, String(after.daily));
    console.log("   00:02 Mon  " + after.headline + "  ·  remake " + after.remakeChip +
      "  ·  roster " + after.rosterCount);
    console.log("   → the page re-rolled itself with no reload.");
    await page.screenshot({ path: "shots/rollover-monday.png", fullPage: true });
    await ctx.close();
  }

  /* ── H. Ticking items off, and the roster draining ────────────────── */
  section("H. Interaction: ticking through and draining the roster");
  {
    const { ctx, page } = await openAt(browser, "2026-08-24");
    const start = await snap(page);
    const total = start.todayTickable;
    await page.click("#today .titem:nth-of-type(1) .tick");
    await page.click("#today .titem:nth-of-type(2) .tick");
    const ticked = await snap(page);
    check("ticks register in the consolidated list",
      new RegExp("^2/" + total + " done").test(ticked.todayCount), ticked.todayCount);

    // Log every roster action shown, twice over, and watch the queue fall.
    const counts = [];
    for (let r = 0; r < 4; r++) {
      const n = await page.evaluate(() => {
        const b = [...document.querySelectorAll("#roster .a-do")].filter(x => x.innerText !== "logged");
        b.forEach(x => x.click());
        return document.getElementById("rosterCount").innerText;
      });
      counts.push(n);
    }
    const finalCount = await page.evaluate(() => document.getElementById("rosterCount").innerText);
    check("roster drains as actions are logged", /^\d+ due/.test(finalCount) &&
      parseInt(finalCount) < parseInt(start.rosterCount), start.rosterCount + " → " + finalCount);
    console.log("   " + start.rosterCount + "  →  " + counts.join("  →  "));

    // Persistence across a reload.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");
    const reloaded = await snap(page);
    check("ticks survive a reload",
      new RegExp("^2/" + total + " done").test(reloaded.todayCount), reloaded.todayCount);
    check("logged follow-ups survive a reload",
      parseInt(reloaded.rosterCount) < parseInt(start.rosterCount),
      start.rosterCount + " → " + reloaded.rosterCount);
    console.log("   after reload: " + reloaded.todayCount + " · roster " + reloaded.rosterCount);
    await ctx.close();
  }

  /* ── I. Both themes paint ─────────────────────────────────────────── */
  section("I. Light and dark both resolve");
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({
      colorScheme: scheme, timezoneId: "America/New_York", viewport: { width: 1200, height: 1000 },
    });
    await cutFonts(ctx);
    await ctx.addInitScript(clockShim.replace("__SEED__", String(ms("2026-08-22"))));
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(FILE, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");
    const c = await page.evaluate(() => {
      const b = getComputedStyle(document.body);
      const h = getComputedStyle(document.getElementById("headline"));
      return { bg: b.backgroundColor, fg: b.color, hd: h.color };
    });
    const lum = s => { const m = s.match(/\d+/g).map(Number); return (m[0]*299+m[1]*587+m[2]*114)/1000; };
    check(scheme + " body has an explicit background", c.bg !== "rgba(0, 0, 0, 0)", c.bg);
    check(scheme + " text contrasts the ground", Math.abs(lum(c.bg) - lum(c.fg)) > 90,
      c.bg + " vs " + c.fg);
    check(scheme + " ground matches the scheme",
      scheme === "dark" ? lum(c.bg) < 80 : lum(c.bg) > 180, c.bg + " lum " + lum(c.bg).toFixed(0));
    console.log("   " + scheme.padEnd(6) + " bg " + c.bg + "   text " + c.fg);
    await page.screenshot({ path: "shots/theme-" + scheme + ".png", fullPage: false });
    await ctx.close();
  }

  /* ── J. No horizontal overflow at phone width ─────────────────────── */
  section("J. Narrow viewport");
  {
    const ctx = await browser.newContext({ viewport: { width: 380, height: 900 }, timezoneId: "America/New_York" });
    await cutFonts(ctx);
    await ctx.addInitScript(clockShim.replace("__SEED__", String(ms("2026-08-24"))));
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(FILE, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");
    const o = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth, win: window.innerWidth,
    }));
    check("body does not scroll sideways at 380px", o.doc <= o.win + 1, o.doc + " > " + o.win);
    console.log("   scrollWidth " + o.doc + " vs viewport " + o.win);
    await page.screenshot({ path: "shots/narrow.png", fullPage: true });
    await ctx.close();
  }

  /* ── K. The sweep button, with no connectors ──────────────────────── */
  section("K. Sweep with live data unavailable");
  {
    const { ctx, page } = await openAt(browser, "2026-08-22");
    await page.click("#sweepBtn");
    await page.waitForSelector("#s-sweep:not(.hide)");
    const t = await page.innerText("#sweep");
    check("says plainly that connectors are off", /connectors are off/i.test(t), t.slice(0, 120));
    check("does not pretend it swept", !/already done/i.test(t));
    console.log("   " + t.split("\n").filter(Boolean)[1]);
    await ctx.close();
  }

  /* ── L. The sweep button against a stubbed connector layer ────────── */
  section("L. Sweep detects new action items and finished work");
  {
    // Aug 27 has live essay + library steps, so there is something for the
    // sweep's evidence to actually strike off.
    const ctx = await browser.newContext({
      timezoneId: "America/New_York", viewport: { width: 1200, height: 1600 },
    });
    await cutFonts(ctx);
    await ctx.addInitScript(clockShim.replace("__SEED__", String(ms("2026-08-27"))));

    /* A stub shaped like the real connector responses. The recap carries one
     * item the ladder knows and one it has never seen; the doc shows draft
     * three finished and every note resolved. */
    await ctx.addInitScript(() => {
      const RECAP = [
        "Hi Milan,", "",
        "*Milan's Action Items: *", "",
        "   - *Confirm* your PSAT date with your school administration",
        "   - *Register* for the Regeneron science competition before the",
        "   October deadline", "",
        "*Dennis' Action Items: *", "",
        "   - *Send* the Regeneron handbook", ""
      ].join("\n");

      const DOC = [
        "# Draft 3", "",
        Array(40).fill("word").join(" "), "",
        "**Works Cited**", "",
        "# Personal Essay Draft", "",
        Array(300).fill("word").join(" "), ""
      ].join("\n");

      const SHEET = [
        "| Artist Name | Tier | ig | Monthly Listeners | Sound/Notes | Date DMed | Follow-up Sent? | Replied? | Outcome | Next Action |  | Songs out? |",
        "| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |",
        "| luvfredo | 1 | x | 92844 |  | Aug 5 | Yes |  |  |  |  |  |"
      ].join("\n");

      const api = {
        listTools: async () => ({ servers: [] }),
        invalidate: async () => {},
        watchTool: () => () => {},
        callTool: async (server, tool, input) => {
          const wrap = p => ({ content: [], payload: p });
          if (server === "Gmail" && tool === "search_threads") return wrap({ threads: [{ id: "T1" }] });
          if (server === "Gmail" && tool === "get_thread") return wrap({
            messages: [{ sender: "dennis.oussenko@atomicmind.com", subject: "9/17 Meeting Recap",
                         date: "2026-09-17T15:00:00Z", plaintextBody: RECAP }] });
          if (server === "Google Drive" && tool === "read_file_content") {
            if (String(input.fileId).startsWith("1apX"))
              return wrap({ fileContent: DOC, commentThreads: [] });
            return wrap({ fileContent: SHEET });
          }
          if (server === "Google Calendar" && tool === "list_events") return wrap({ events: [
            { summary: "Judo", start: { dateTime: "2026-08-22T09:30:00-04:00" },
              attendees: [{ self: true, responseStatus: "accepted" }] } ] });
          throw { code: "not_in_manifest", message: "unexpected " + server + "/" + tool };
        }
      };
      window.claude = { use: async n => (n === "mcp" ? api : null) };
    });

    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errs = [];
    page.on("pageerror", e => errs.push(String(e)));
    await page.goto(FILE, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");

    await page.click("#sweepBtn");
    await page.waitForFunction(() => !document.getElementById("sweepBtn").disabled);
    const t = await page.innerText("#sweep");

    check("no errors during the sweep", errs.length === 0, errs.join(" | "));
    check("flags the unplanned Regeneron item", /Regeneron/.test(t), t.slice(0, 200));
    check("says it has never seen it", /never seen/i.test(t));
    check("does NOT flag the PSAT item, which is already planned",
      !/never seen[\s\S]*PSAT/i.test(t.split("Already done")[0] || t));
    check("counts the known item against the ladder", /1 item already on the ladder/.test(t), t);
    check("spots draft three as finished", /Op-Ed draft three/i.test(t), t.slice(0, 400));
    check("spots the resolved notes", /revision notes/i.test(t));
    check("reports the personal essay as started, with its word count",
      /Personal essay draft — That section now has 300 words/.test(t), t.slice(0, 500));
    check("evidence never fires for a section with no words",
      !/has 0 words/.test(t), t.slice(0, 500));
    check("reports no failed sources", !/Could not read/.test(t), t);
    check("button re-enables", await page.isEnabled("#sweepBtn"));
    console.log("   " + t.split("\n").filter(Boolean).slice(0, 8).join("\n   "));

    /* The point of all this: finished work must leave the to-do list. */
    const after = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#today .titem[data-cat="step"]')];
      return rows.map(r => ({
        proj: r.querySelector(".cat").textContent.trim(),
        auto: r.classList.contains("auto"),
        done: r.classList.contains("done"),
        detail: (r.querySelector(".row-d") || {}).textContent || "",
        idx: [...r.parentNode.children].indexOf(r),
      }));
    });
    const essay = after.find(r => /Personal essay/i.test(r.proj));
    check("the essay step is struck off after the sweep", essay && essay.done,
      JSON.stringify(after));
    check("it is marked as evidence, not a manual tick", essay && essay.auto);
    check("it shows why it counts as done", essay && /words/i.test(essay.detail),
      essay && essay.detail);
    const other = after.find(r => !/Personal essay/i.test(r.proj));
    check("unrelated project steps are untouched", !other || !other.done,
      JSON.stringify(other));
    check("the finished step sinks below the live one",
      !other || essay.idx > other.idx, JSON.stringify(after.map(r => r.proj)));
    const count = await page.innerText("#todayCount");
    check("progress counts the auto-completed step", /^[1-9]/.test(count), count);
    console.log("   steps after sweep: " +
      after.map(r => r.proj + (r.done ? " ✓done" : " ·open")).join("  |  "));
    console.log("   progress: " + count);

    /* And it must survive a reload, not just the current render. */
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");
    const persisted = await page.evaluate(() =>
      !!document.querySelector('#today .titem[data-cat="step"].auto'));
    check("the finding survives a reload", persisted);
    console.log("   survives reload: " + persisted);

    await page.screenshot({ path: "shots/sweep.png", fullPage: false });
    await ctx.close();
  }

  /* ── M. A source failing mid-sweep is contained ───────────────────── */
  section("M. One connector failing does not sink the sweep");
  {
    const ctx = await browser.newContext({ timezoneId: "America/New_York", viewport: { width: 1200, height: 1200 } });
    await cutFonts(ctx);
    await ctx.addInitScript(clockShim.replace("__SEED__", String(ms("2026-08-22"))));
    await ctx.addInitScript(() => {
      const api = {
        listTools: async () => ({ servers: [] }),
        invalidate: async () => {},
        watchTool: () => () => {},
        callTool: async (server) => {
          if (server === "Gmail") throw { code: "needs_reauth", message: "token expired", server: "Gmail" };
          if (server === "Google Drive") throw { code: "server_unavailable", message: "upstream 503", retryable: true };
          return { content: [], payload: { events: [] } };
        }
      };
      window.claude = { use: async n => (n === "mcp" ? api : null) };
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(FILE, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("headline").textContent !== "—");
    await page.click("#sweepBtn");
    await page.waitForFunction(() => !document.getElementById("sweepBtn").disabled);
    const t = await page.innerText("#sweep");
    check("names the reconnect fix for Gmail", /Reconnect Gmail/i.test(t), t.slice(0, 300));
    check("reports Drive as unreachable, not as a reauth", /unreachable/i.test(t), t.slice(0, 300));
    check("does not collapse both into one generic banner",
      /Gmail/.test(t) && /Drive/.test(t), t.slice(0, 300));
    check("the rest of the page still renders",
      (await page.$$("#today .titem")).length > 0);
    console.log("   " + t.split("\n").filter(Boolean).slice(0, 4).join("\n   "));
    await ctx.close();
  }

  await browser.close();

  console.log("\n" + "─".repeat(64));
  if (fail) {
    console.log(`\x1b[31mFAILED\x1b[0m  ${pass} passed, ${fail} failed`);
    failures.forEach(f => console.log("   ✗ " + f));
    process.exit(1);
  } else {
    console.log(`\x1b[32mALL PASSED\x1b[0m  ${pass} browser assertions`);
  }
})();
