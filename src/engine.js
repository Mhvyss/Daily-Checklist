/* Daily Checklist — deterministic date engine.
 *
 * This file is the ONE source of truth. It is inlined verbatim into the
 * published page by build.js and exercised verbatim by verify.js, so the
 * behaviour that is tested is the behaviour that ships.
 *
 * Dates are handled as "YYYY-MM-DD" strings converted to an integer day
 * number via Date.UTC. No local-timezone arithmetic anywhere, so the same
 * input always yields the same output regardless of where it runs.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ENGINE = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ---------------------------------------------------------------- dates */

  function dayNum(iso) {
    var p = String(iso).split("-").map(Number);
    return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
  }
  function isoOf(n) {
    return new Date(n * 86400000).toISOString().slice(0, 10);
  }
  /** 0=Sun .. 6=Sat */
  function dow(iso) {
    return new Date(dayNum(iso) * 86400000).getUTCDay();
  }
  /** Mon=0 .. Sun=6 — the producer week runs Monday to Sunday. */
  function weekIdx(iso) {
    return (dow(iso) + 6) % 7;
  }
  /** ISO date of the Monday that starts this date's week. */
  function weekStart(iso) {
    return isoOf(dayNum(iso) - weekIdx(iso));
  }
  function addDays(iso, n) {
    return isoOf(dayNum(iso) + n);
  }
  function daysBetween(a, b) {
    return dayNum(b) - dayNum(a);
  }
  var DOW_NAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function pretty(iso) {
    var p = iso.split("-").map(Number);
    return DOW_NAME[dow(iso)] + ", " + MON[p[1] - 1] + " " + p[2];
  }
  function shortDate(iso) {
    var p = iso.split("-").map(Number);
    return MON[p[1] - 1] + " " + p[2];
  }

  /* ----------------------------------------------------------------- data */

  var DATA = {
    snapshot: "2026-08-26",
    owner: "Milan",
    timezone: "America/New_York",

    /* Appear every single day, no exceptions. */
    nonNegotiables: [
      { id: "math", label: "Math practice", detail: "30 minutes", mins: 30 },
      { id: "violin", label: "Violin practice", detail: "45 minutes", mins: 45 },
      { id: "read", label: "Read Project Hail Mary", detail: "2 chapters", mins: 30 },
      { id: "post", label: "Post 1 short-form video", detail: "producer account — @prodbabystu", mins: 20 }
    ],

    /* One per week, due by Sunday, resets Monday. */
    weekly: { id: "remake", label: "1 remake", detail: "due by Sunday", mins: 90 },

    dmQuotaPerWeek: 20,
    rosterFileId: "1fxrI_1KjlUqDya8xuCuNSJGMogqxkN4KcmVd34nV3zM",

    /* Roster, transcribed from "Artist Roster Tracker" (sheet modified Aug 17).
     * dmed / replied are ISO or null. repliedApprox=true means the sheet said
     * "Yes" with no date, so the DM date is used as the anchor — flagged in
     * the corrections list rather than silently assumed. */
    roster: [
      { name: "luvfredo", tier: 1, ml: 92844, ig: "luvfredo1", dmed: "2026-08-05", followUp: false, replied: null, next: "Too big — not worth nudging further, per sheet" },
      { name: "Ketchum", tier: 1, ml: 72000, ig: "iketchumall", dmed: "2026-08-05", followUp: false, replied: "2026-08-11", next: "wait for verse", promised: true, note: "Sent beats (siinamota 155bpm), added on Discord" },
      { name: "yiru", tier: 2, ml: 32770, ig: "yirubeen", dmed: "2026-08-05", followUp: true, replied: "2026-08-06", next: "Wait for verse", promised: true, note: "Asked to send beats; follow-up already sent" },
      { name: "xenx", tier: 2, ml: 25034, ig: "helloxenx", dmed: "2026-08-05", followUp: false, replied: null, next: "Doesn't make music anymore, per sheet — hold off" },
      { name: "incendiary", tier: 2, ml: 12000, ig: "goddamnparasite", dmed: "2026-07-15", followUp: true, replied: "2026-07-27", next: "Wait for verses", promised: true, note: "Sent beats; follow-up already sent" },
      { name: "cohjo", tier: 3, ml: 7000, ig: "cohjoo", dmed: "2026-08-05", followUp: false, replied: null, next: "" },
      { name: "FLAE", tier: 3, ml: 1833, ig: "flae_clouds", dmed: "2026-08-05", followUp: false, replied: null, next: "" },
      { name: "Cimmi", tier: 3, ml: 1003, ig: "iam.cimmi", dmed: "2026-08-07", followUp: false, replied: "2026-08-11", next: "wait for verse", promised: true, note: "Sent beats" },

      { name: "lyn", tier: null, ml: null, ig: "discord", dmed: "2026-08-13", followUp: false, replied: "2026-08-13", repliedApprox: true, next: "Artist recording — wait for send back", promised: true },
      { name: "traykay!", tier: null, ml: null, ig: "discord", dmed: "2026-08-15", followUp: false, replied: "2026-08-15", repliedApprox: true, next: "Said soon — wait for verse", promised: true },
      { name: "SNappz", tier: null, ml: null, ig: "tiktok/discord", dmed: "2026-08-16", followUp: false, replied: "2026-08-16", repliedApprox: true, next: "Wait for finished track (Discord: stu_00265)", promised: true },

      { name: "Mxdboi", tier: 4, ml: 612, ig: "", dmed: "2026-08-17", followUp: false, replied: "2026-08-17", repliedApprox: true, next: "Remastering — wait for verse", promised: true },
      { name: "6ixteen", tier: 4, ml: 357, ig: "", dmed: "2026-08-17", followUp: false, replied: "2026-08-17", repliedApprox: true, next: "Wait for verse (Discord: 16sluts)", promised: true },

      { name: "W6ckst6r", tier: null, ml: null, ig: "discord", dmed: null, followUp: false, replied: null, next: "They DMed you first, on Discord — beats already sent per sheet, but there is no outbound-DM date to anchor a follow-up.", noDate: true },

      { name: "neek", tier: 3, ml: 9179, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "brysce", tier: 3, ml: 3543, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "Sixteenrain", tier: 3, ml: 2317, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "BE4N", tier: 3, ml: 2077, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "Zay2Ka$h", tier: 3, ml: 1636, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "kin", tier: 3, ml: 1386, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "eee!", tier: 3, ml: 1000, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "MLA(TM)", tier: 4, ml: 862, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "Krystlz", tier: 4, ml: 463, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "zayna", tier: 4, ml: 437, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "Discxver", tier: 4, ml: 205, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "loctify", tier: 4, ml: null, ig: "loctifyy", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "WeRelyonGen.", tier: 4, ml: null, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "exxsto", tier: null, ml: null, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "3EQUAL", tier: null, ml: null, ig: "", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "amir", tier: null, ml: null, ig: "everything4amir", dmed: "2026-08-17", followUp: false, replied: null, next: "Sent beats on Gmail — wait for reply" },
      { name: "ashryno", tier: null, ml: null, ig: "ashrynoo", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },
      { name: "kaisani", tier: null, ml: null, ig: "hikaisani", dmed: "2026-08-17", followUp: false, replied: null, next: "Wait for reply" },

      /* No DM date in the sheet — cannot enter either bucket. Surfaced as a correction. */
      { name: "Chaes", tier: 4, ml: 301, ig: "", dmed: null, followUp: false, replied: null, next: "run it back", noDate: true },
      { name: "Cristal Ventura", tier: 5, ml: 82, ig: "", dmed: null, followUp: false, replied: null, next: "angels dont cry", noDate: true }
    ],

    /* Big projects, back-planned from their deadline. Only the step whose
     * date matches lands on that day's list. */
    projects: [
      {
        id: "essay",
        name: "Personal essay first draft",
        deadline: "2026-09-03",
        deadlineLabel: "Dennis session, Thu Sep 3, 2:00pm",
        why: "The heading exists in the shared doc but the section is empty. Dennis expects a draft branching off the op-ed material.",
        steps: [
          { date: "2026-08-27", text: "Pick which op-ed anecdote becomes the essay's spine. Write 3 sentences on why that one.", mins: 15 },
          { date: "2026-08-28", text: "Write the 5-beat outline for the essay.", mins: 30 },
          { date: "2026-08-29", text: "Draft the opening scene — about 250 words.", mins: 40 },
          { date: "2026-08-30", text: "Draft the middle / the turn — about 250 words.", mins: 40 },
          { date: "2026-08-31", text: "Draft the reflection and ending — about 250 words.", mins: 40 },
          { date: "2026-09-01", text: "Read through and cut to a clean ~650 words.", mins: 30 },
          { date: "2026-09-02", text: "Paste into “Personal Essay Draft” in the shared doc; note open questions for Dennis.", mins: 20 }
        ]
      },
      {
        id: "schoolhouse",
        name: "Schoolhouse tutoring certification",
        deadline: "2026-09-03",
        deadlineLabel: "Dennis session, Thu Sep 3",
        why: "Eligible to tutor Algebra 1 and Geometry. Needs LEADS training plus both course challenges.",
        /* Paused by Milan on Aug 23: the course-challenge material has gaps he
         * has not covered yet, so he asked Dennis what the smartest next step
         * is. The steps below stay written down but produce nothing daily
         * until Dennis answers. */
        onHold: {
          since: "2026-08-23",
          waitingOn: "Dennis",
          reason: "There is a fair amount of material in the Algebra 1 and Geometry challenges you have not covered yet, so you asked Dennis what the smartest next step is before sinking time into it. Dennis replied Aug 24: hold off, keep it as an active goal, and revisit the training and course challenges once you're comfortable with the math curriculum later this fall."
        },
        steps: [
          { date: "2026-08-23", text: "Log into Schoolhouse and start LEADS training, module 1.", mins: 30 },
          { date: "2026-08-25", text: "Finish the remaining LEADS training modules.", mins: 40 },
          { date: "2026-08-28", text: "Sit the Algebra 1 course challenge.", mins: 45 },
          { date: "2026-08-30", text: "Sit the Geometry course challenge.", mins: 45 },
          { date: "2026-09-01", text: "Buffer — retake whichever challenge you did not pass, otherwise mark this done.", mins: 30 }
        ]
      },
      {
        id: "psat",
        name: "PSAT benchmark",
        deadline: "2026-09-03",
        deadlineLabel: "Dennis session, Thu Sep 3",
        why: "You already confirmed with your dean that Avenues gives the PSAT 10 in the spring, not October, so Dennis is keeping this year's prep light — a comfortable baseline score, not a grind. ScoreSmart login arrived from Rachel on Aug 20.",
        steps: [
          { date: "2026-08-26", text: "Log into ScoreSmart, confirm the account works, and block Saturday morning for the test.", mins: 15 },
          { date: "2026-08-29", text: "Sit the full benchmark practice PSAT in one uninterrupted block.", mins: 165 },
          { date: "2026-08-30", text: "Send the score report to Dennis and Rachel.", mins: 10 }
        ]
      },
      {
        id: "library",
        name: "Muhlenberg Library fireside chat",
        deadline: "2026-09-03",
        deadlineLabel: "Report progress to Dennis, Thu Sep 3",
        why: "Muhlenberg has a 4–6 month application runway, so the outreach has to start now to be worth anything.",
        steps: [
          { date: "2026-08-26", text: "Find the Muhlenberg Library programming contact and their proposal requirements.", mins: 25 },
          { date: "2026-08-27", text: "Draft the fireside-chat pitch email — format, timing, your mom as the Stanford nutrition expert.", mins: 30 },
          { date: "2026-08-28", text: "Send the pitch email.", mins: 10 }
        ]
      },
      {
        id: "childrensbook",
        name: "Children's book presentation outline",
        deadline: "2026-09-03",
        deadlineLabel: "Dennis session, Thu Sep 3",
        why: "The second library project, at a different venue, so it can run on a faster turnaround than Muhlenberg.",
        steps: [
          { date: "2026-08-31", text: "Pick the concept and the target age group. Five bullets, no more.", mins: 25 },
          { date: "2026-09-01", text: "Draft the presentation outline.", mins: 35 },
          { date: "2026-09-02", text: "Tighten it and send to Dennis with your venue questions.", mins: 20 }
        ]
      },
      {
        id: "dialogues",
        name: "Schoolhouse Dialogues #3",
        deadline: "2026-09-03",
        deadlineLabel: "Dennis session, Thu Sep 3",
        why: "Two done (DEI, foreign intervention). Three is the portfolio minimum; Dennis suggested aiming for five. Schoolhouse also wrote on Aug 25: Fall Dialogues Clubs start in about two weeks and run Sep–Dec every other week, which is the cheaper route to five than booking them one at a time.",
        steps: [
          { date: "2026-08-26", text: "Book dialogue #3 at schoolhouse.world/dialogues.", mins: 10 },
          { date: "2026-09-02", text: "Complete dialogue #3.", mins: 60 }
        ]
      }
    ],

    /* Calendar snapshot. rsvp:"needsAction" means an unanswered invite. */
    calendar: [
      { date: "2026-08-26", time: "7:00–8:00am", title: "Judo", rsvp: null },
      { date: "2026-08-27", time: "2:45–3:45pm", title: "Milan — Op-Ed (Brenna Feeney)", rsvp: null },
      { date: "2026-08-28", time: "7:00–8:00pm", title: "slayr — Half Blood Tour, Irving Plaza", rsvp: null },
      { date: "2026-08-29", time: "9:30–11:00am", title: "Judo basics", rsvp: null },
      { date: "2026-08-31", time: "7:00–8:00am", title: "Judo", rsvp: null },
      { date: "2026-09-02", time: "7:00–8:00am", title: "Judo", rsvp: null },
      { date: "2026-09-03", time: "2:00–3:00pm", title: "Milan | Dennis | HA Session", rsvp: null },
      { date: "2026-09-03", time: "7:00–9:00pm", title: "slayr — Half Blood Tour, Irving Plaza", rsvp: null },
      { date: "2026-09-05", time: "9:30–11:00am", title: "Judo basics", rsvp: null },
      { date: "2026-09-07", time: "7:00–8:00am", title: "Judo", rsvp: null },
      { date: "2026-09-09", time: "7:00–8:00am", title: "Judo", rsvp: null }
    ],

    /* Action items pulled out of message bodies, not just subject lines. */
    mail: [
      { id: "scoresmart", from: "Rachel Potts", date: "2026-08-20", text: "ScoreSmart account is live; login is in her Aug 20 email.", urgent: false },
      { id: "dialogues-club", from: "Schoolhouse (Rebecca)", date: "2026-08-25", text: "Fall Dialogues Clubs kick off in about two weeks and she asks you to sign up right away. Clubs run Sep–Dec, meet an hour every other week, and 3+ sessions earns the Dialogues Portfolio Dennis wants you building.", urgent: true },
      { id: "math-placement", from: "Ms. Achenbaum (Avenues)", date: "2026-08-26", text: "You wrote this morning asking to be considered for Advanced Integrated Math after Ms. Rowe connected you. Nothing to do until she replies — but chase it if the school year starts without an answer.", urgent: false }
    ],

    /* Read out of the shared Google Doc "Milan - Op-Ed" (modified Aug 22).
     * Counts exclude each section's Works Cited block, so draft two and
     * draft three each read 28 words lower than a raw section count. */
    doc: {
      title: "Milan - Op-Ed",
      fileId: "1apXn2ledIKVEvbV9AdOsC6jPmr-GsYLt1v2aS7Oyun8",
      drafts: [
        { name: "Draft 1", words: 4035 },
        { name: "Draft 2", words: 1804 },
        { name: "Op-Ed Draft (sectioned working copy)", words: 683 },
        { name: "Draft 3", words: 1197, target: 1200, onTarget: true },
        { name: "Personal Essay Draft", words: 0, empty: true }
      ],
      /* All 8 comment threads (including the 4 revision notes Milan left
       * himself) are resolved as of Aug 22 — the op-ed is fully done. */
      openNotes: []
    },

    /* Producer socials. No connector exists for any of these. */
    socials: {
      handle: "prodbabystu",
      profile: "Producer Browser",
      platforms: ["Instagram", "Discord", "TikTok", "SoundCloud"]
    },

    /* Sheet rows that do not match what the doc/mail/calendar say, or that
     * are internally malformed. */
    sheetCorrections: [
      { row: "incendiary", change: "“Follow-up Sent?” says No, but “sent follow up” is sitting in an unnamed column further right. Set Follow-up Sent? = Yes (Jul 27) and clear the stray cell." },
      { row: "yiru", change: "“Follow-up Sent?” says No, and the stray column now reads “Nudged” (not “follow up sent”). Confirm whether an actual follow-up went out and record it in the right column instead of the stray one." },
      { row: "Chaes", change: "“discord connection” is in the Date DMed column, so this row has no usable date and can never trigger a follow-up. Move it to Sound/Notes and put a real date in Date DMed." },
      { row: "Cristal Ventura", change: "Same as Chaes — “discord connection” is in Date DMed. Move it and add a real date." },
      { row: "lyn, traykay!, SNappz, Mxdboi, 6ixteen", change: "Replied? = “Yes” with no date, so the nudge clock has to be anchored to the DM date instead. Put the actual reply date in Replied?." },
      { row: "kin", change: "Replied? says No, but Next Action reads “In convo,” which implies contact has actually happened. Clarify and backfill a Replied? date if a conversation is genuinely underway." },
      { row: "cohjo, FLAE", change: "Both show a “Nudged” note in the stray column despite Replied? = No/blank. Unclear whether this reflects a real outreach action already taken — confirm and record it in the correct column." },
      { row: "xenx", change: "Next Action says “Doesnt make music anymore.” The tracker has no way to close out a row, so this artist will keep resurfacing in the weekly outreach queue unless a follow-up is logged to retire it." },
      { row: "luvfredo", change: "Next Action says “Too big not worth nudging.” Same issue as xenx — log a follow-up to stop this row from resurfacing, since the sheet records a decision the tracker can't otherwise see." },
      { row: "Cimmi", change: "Stray column says “Nudged” despite this being a bucket-2 (replied + promised) row with no field to record a baseline nudge. Confirm whether a nudge already went out after the Aug 11 reply so the 7-day clock isn't effectively restarted twice." },
      { row: "W6ckst6r", change: "New row. “Date DMed” says “He dmed me” — an inbound contact, not an outbound DM date, same problem as Chaes/Cristal Ventura. Outcome already says beats were sent; log the real date so a follow-up clock can start." }
    ]
  };

  /* ------------------------------------------------- recap drift detection */

  /* Which of Dennis's action items the current ladder already covers. Anything
   * a recap contains that matches none of these is work the planner has never
   * seen, and is surfaced rather than silently dropped. */
  var PLANNED = [
    { re: /psat date|confirm.*psat/i,                     project: "psat" },
    { re: /benchmark|practice test|scoresmart/i,          project: "psat" },
    { re: /muhlenberg|fireside/i,                         project: "library" },
    { re: /children'?s book|storytelling/i,               project: "childrensbook" },
    { re: /schoolhouse|leads training|course challenge|certif/i, project: "schoolhouse" },
    /* personal essay must be tested before the op-ed rule: the essay item
     * says "branching off from the op-ed material" and would match /op-ed/. */
    { re: /personal essay/i,                              project: "essay" },
    { re: /draft (two|2|three|3)|1,?200 words|cut.*draft|op-?ed/i, project: "oped" },
    { re: /dialogue/i,                                    project: "dialogues" }
  ];

  /** Pull the "Milan's Action Items" bullets out of a recap email body. */
  function parseActionItems(body) {
    if (!body) return [];
    var text = String(body).replace(/\r/g, "");
    var start = text.search(/Milan'?s\s*Action\s*Items/i);
    if (start < 0) return [];
    var rest = text.slice(start);
    rest = rest.slice(rest.indexOf("\n") + 1);
    var stop = rest.search(/Dennis'?\s*Action\s*Items|^\s*(With|We're all set|Talk soon|All the best)/im);
    if (stop > 0) rest = rest.slice(0, stop);

    var items = [], cur = null;
    rest.split("\n").forEach(function (raw) {
      var line = raw.replace(/\s+$/, "");
      var bullet = line.match(/^\s*[-•*]\s+(.+)$/);
      if (bullet && !/^\s*\*[A-Z][^*]*\*\s*:?\s*$/.test(line)) {
        if (cur) items.push(cur);
        cur = bullet[1];
      } else if (cur && /\S/.test(line)) {
        cur += " " + line.trim();      // wrapped continuation of the bullet
      } else if (cur) {
        items.push(cur); cur = null;
      }
    });
    if (cur) items.push(cur);

    return items
      .map(function (s) { return s.replace(/\*/g, "").replace(/\s+/g, " ").trim(); })
      .filter(function (s) { return s.length > 8; });
  }

  /** Split recap items into ones the ladder covers and ones it does not. */
  function classifyActionItems(items) {
    var known = [], unknown = [];
    (items || []).forEach(function (t) {
      var hit = null;
      for (var i = 0; i < PLANNED.length; i++) {
        if (PLANNED[i].re.test(t)) { hit = PLANNED[i].project; break; }
      }
      if (hit) known.push({ text: t, project: hit });
      else unknown.push({ text: t });
    });
    return { known: known, unknown: unknown };
  }

  /** Names the ladder uses, for reporting which project an item mapped to. */
  function projectName(id) {
    var p = DATA.projects.filter(function (x) { return x.id === id; })[0];
    return p ? p.name : id;
  }

  /* --------------------------------------------------------------- engine */

  var FOLLOW_UP_DAYS = 7;
  var MAX_ROSTER_ACTIONS_PER_DAY = 8; // keep the day finishable in one sitting

  /* Actions you have logged on the page. Recorded permanently (not per-day),
   * because that is what makes a name leave the list:
   *   followUpSent[name] = ISO  — bucket 1 satisfied, stop asking.
   *   nudged[name]       = ISO  — bucket 2 clock restarts from that date.
   * Without this the buckets never drain and the page becomes wallpaper. */
  function normOverrides(ov) {
    ov = ov || {};
    return { followUpSent: ov.followUpSent || {}, nudged: ov.nudged || {} };
  }

  /** Bucket 1 — DMed 7+ days ago, no reply, no follow-up sent yet. */
  function bucketOne(today, ov) {
    ov = normOverrides(ov);
    return DATA.roster
      .filter(function (a) {
        if (!a.dmed || a.replied || a.followUp) return false;
        if (ov.followUpSent[a.name]) return false; // you already sent it
        return daysBetween(a.dmed, today) >= FOLLOW_UP_DAYS;
      })
      .map(function (a) {
        return { artist: a, days: daysBetween(a.dmed, today), kind: "follow-up", since: a.dmed };
      });
  }

  /** Bucket 2 — they replied and promised something, then went quiet 7+ days.
   * A logged nudge restarts the clock rather than removing them: they still
   * owe you a verse, you just should not chase again for another week. */
  function bucketTwo(today, ov) {
    ov = normOverrides(ov);
    return DATA.roster
      .filter(function (a) { return a.replied && a.promised; })
      .map(function (a) {
        var last = ov.nudged[a.name] && dayNum(ov.nudged[a.name]) > dayNum(a.replied)
          ? ov.nudged[a.name] : a.replied;
        return { artist: a, days: daysBetween(last, today), kind: "nudge", since: last,
                 nudgedBefore: !!ov.nudged[a.name] };
      })
      .filter(function (x) { return x.days >= FOLLOW_UP_DAYS; });
  }

  /** Tier first, then reach, then how overdue. */
  function rankRoster(list) {
    return list.slice().sort(function (x, y) {
      var tx = x.artist.tier == null ? 99 : x.artist.tier;
      var ty = y.artist.tier == null ? 99 : y.artist.tier;
      if (tx !== ty) return tx - ty;
      var mx = x.artist.ml || 0, my = y.artist.ml || 0;
      if (mx !== my) return my - mx;
      return y.days - x.days;
    });
  }

  /** New DMs sent inside the Mon–Sun week containing `today`. */
  function dmsThisWeek(today) {
    var ws = weekStart(today), we = addDays(ws, 6);
    return DATA.roster.filter(function (a) {
      return a.dmed && dayNum(a.dmed) >= dayNum(ws) && dayNum(a.dmed) <= dayNum(we);
    }).length;
  }

  function weeklyRemake(today) {
    var idx = weekIdx(today);            // Mon=0 .. Sun=6
    var daysLeft = 6 - idx;              // 0 on Sunday
    var status = daysLeft === 0 ? "due-today" : daysLeft <= 2 ? "tight" : "on-track";
    return {
      id: DATA.weekly.id,
      label: DATA.weekly.label,
      detail: DATA.weekly.detail,
      mins: DATA.weekly.mins,
      weekOf: weekStart(today),
      dueDate: addDays(weekStart(today), 6),
      daysLeft: daysLeft,
      status: status,
      note: daysLeft === 0
        ? "Due today. This is the last day of the week."
        : daysLeft === 1
          ? "Due tomorrow."
          : daysLeft + " days left this week."
    };
  }

  /* `satisfied` maps a project id to why the sources say its work is already
   * finished (e.g. draft three is in the doc at 1,225 words). Steps for that
   * project are still listed, but marked done with the evidence — the page
   * should never keep asking for work it can see you have done. */
  function projectStepsFor(today, satisfied) {
    satisfied = satisfied || {};
    var out = [];
    DATA.projects.forEach(function (p) {
      /* A held project keeps its ladder on the page but asks for nothing
       * today — it is blocked on someone else, not on Milan. */
      if (p.onHold) return;
      p.steps.forEach(function (s) {
        if (s.date === today) {
          out.push({
            satisfied: !!satisfied[p.id],
            satisfiedWhy: satisfied[p.id] || null,
            projectId: p.id,
            project: p.name,
            deadline: p.deadline,
            deadlineLabel: p.deadlineLabel,
            text: s.text,
            mins: s.mins,
            daysToDeadline: daysBetween(today, p.deadline),
            stepIndex: p.steps.indexOf(s) + 1,
            stepCount: p.steps.length
          });
        }
      });
    });
    return out;
  }

  function eventsFor(today, spanDays) {
    var end = addDays(today, spanDays == null ? 7 : spanDays);
    return DATA.calendar.filter(function (e) {
      return dayNum(e.date) >= dayNum(today) && dayNum(e.date) <= dayNum(end);
    });
  }

  function warningsFor(today, opts) {
    opts = opts || {};
    var w = [];

    /* 1. Snapshot age — the page cannot re-read your socials on its own. */
    var age = daysBetween(DATA.snapshot, today);
    if (!opts.live && age > 0) {
      w.push({
        id: "snapshot-age",
        level: age >= 3 ? "high" : "medium",
        title: "Working from a " + age + "-day-old sweep",
        body: "Gmail, Calendar and the roster sheet were last read on " + shortDate(DATA.snapshot) +
          ". Connect the live sources or re-run the sweep before trusting the roster buckets."
      });
    }

    /* 2. Unanswered invites, escalating as the event approaches. */
    DATA.calendar.forEach(function (e) {
      if (e.rsvp !== "needsAction") return;
      var d = daysBetween(today, e.date);
      if (d < 0) return;
      w.push({
        id: "rsvp-" + e.date + "-" + e.title,
        level: d <= 2 ? "high" : "medium",
        title: "Unanswered invite: " + e.title,
        body: shortDate(e.date) + " at " + e.time + " — your RSVP is still “needs action”" +
          (d === 0 ? ", and it is today." : d === 1 ? ", and it is tomorrow." : ", " + d + " days out.")
      });
    });

    /* 3. Calendar disagrees with mail. */
    DATA.calendar.forEach(function (e) {
      if (e.conflict !== "ticketSold" ) return;
      if (daysBetween(today, e.date) < 0) return;
      w.push({
        id: "conflict-" + e.date,
        level: "medium",
        title: "Calendar says you are going to " + e.title,
        body: "Ticketmaster emailed on Aug 21 that your listing for this show sold. The calendar entry is stale — delete it or you will keep planning around a show you sold your seat to."
      });
    });

    /* 4. The doc disagrees with Dennis's recap. */
    if (opts.docOnTarget !== false) {
      w.push({
        id: "doc-vs-recap",
        level: "low",
        title: "One of Dennis's action items is already done",
        body: "The 8/20 recap asks you to cut draft two to ~1,200 words as a new draft three. Draft 3 is already in the doc at 1,197 words. Tell him rather than redoing it."
      });
    }

    /* 5. DM quota. */
    var used = dmsThisWeek(today), quota = DATA.dmQuotaPerWeek;
    if (used >= quota) {
      w.push({
        id: "quota",
        level: "medium",
        title: "New-DM quota is spent for this week",
        body: used + " of " + quota + " new DMs already went out in the week of " + shortDate(weekStart(today)) +
          ". Follow-ups and nudges to people you already contacted are not new DMs — those still go out."
      });
    }

    /* 6. Roster spike. */
    var total = bucketOne(today, opts.overrides).length + bucketTwo(today, opts.overrides).length;
    if (total >= 10) {
      w.push({
        id: "roster-spike",
        level: "medium",
        title: total + " roster actions land today",
        body: "That is more than one sitting. The list shows the top " + MAX_ROSTER_ACTIONS_PER_DAY +
          " by tier and reach; the rest are queued below and roll to tomorrow."
      });
    }

    /* 7. The sheet-lags-reality warning the roster rules call for. */
    var waiting = DATA.roster.filter(function (a) {
      return /wait for reply/i.test(a.next || "");
    }).length;
    if (waiting > 0) {
      w.push({
        id: "sheet-lag",
        level: opts.live ? "low" : "medium",
        title: waiting + " rows say “Wait for reply” and cannot be verified",
        body: "Those are exactly the rows that go stale. Confirming them means reading Instagram, Discord, TikTok and SoundCloud as @" +
          DATA.socials.handle + " in the “" + DATA.socials.profile + "” Chrome profile — no connector can reach those."
      });
    }

    /* 8. Anything paused waiting on someone else. Held work must never just
     * disappear — and a reply that never arrives is its own problem. */
    DATA.projects.forEach(function (p) {
      if (!p.onHold) return;
      var waited = daysBetween(p.onHold.since, today);
      if (waited < 0) return;
      w.push({
        id: "hold-" + p.id,
        level: waited >= 4 ? "medium" : "low",
        title: p.name + " is on hold",
        body: "Paused " + shortDate(p.onHold.since) + ", waiting on " + p.onHold.waitingOn + ". " +
          (waited >= 4
            ? "That is " + waited + " days with no answer — chase it, or decide without them."
            : "No steps for it until then.")
      });
    });

    /* 9. Weekly remake escalation. */
    var wk = weeklyRemake(today);
    if (wk.status !== "on-track") {
      w.push({
        id: "remake",
        level: wk.status === "due-today" ? "high" : "medium",
        title: wk.status === "due-today" ? "The weekly remake is due today" : "Weekly remake: " + wk.daysLeft + " day(s) left",
        body: "It resets Monday whether or not it is finished. Week of " + shortDate(wk.weekOf) + "."
      });
    }

    var order = { high: 0, medium: 1, low: 2 };
    return w.sort(function (a, b) { return order[a.level] - order[b.level]; });
  }

  /** The whole day, computed from `today` alone. */
  function buildDay(today, opts) {
    opts = opts || {};
    var b1 = rankRoster(bucketOne(today, opts.overrides));
    var b2 = rankRoster(bucketTwo(today, opts.overrides));
    var all = rankRoster(b1.concat(b2));
    var shown = all.slice(0, MAX_ROSTER_ACTIONS_PER_DAY);
    var queued = all.slice(MAX_ROSTER_ACTIONS_PER_DAY);

    var steps = projectStepsFor(today, opts.satisfied);
    var wk = weeklyRemake(today);

    var mins = 0;
    DATA.nonNegotiables.forEach(function (n) { mins += n.mins; });
    steps.forEach(function (s) { if (!s.satisfied) mins += s.mins; });
    mins += shown.length * 4;
    if (wk.status !== "on-track") mins += wk.mins;

    return {
      date: today,
      pretty: pretty(today),
      dow: dow(today),
      isMonday: dow(today) === 1,
      nonNegotiables: DATA.nonNegotiables.slice(),
      weekly: wk,
      steps: steps,
      roster: { bucketOne: b1, bucketTwo: b2, shown: shown, queued: queued, total: all.length },
      events: DATA.calendar.filter(function (e) { return e.date === today; }),
      week: eventsFor(today, 7),
      mail: DATA.mail.slice(),
      warnings: warningsFor(today, opts),
      dmsThisWeek: dmsThisWeek(today),
      dmQuota: DATA.dmQuotaPerWeek,
      estimatedMinutes: mins
    };
  }

  /** Projects currently paused on someone else. */
  function heldProjects(today) {
    return DATA.projects.filter(function (p) { return !!p.onHold; }).map(function (p) {
      return {
        id: p.id, name: p.name, deadline: p.deadline,
        since: p.onHold.since, waitingOn: p.onHold.waitingOn, reason: p.onHold.reason,
        daysWaiting: today ? daysBetween(p.onHold.since, today) : null
      };
    });
  }

  /** Every remaining step of every project, for the ladder view. */
  function ladder(fromDate) {
    return DATA.projects.map(function (p) {
      return {
        id: p.id,
        name: p.name,
        deadline: p.deadline,
        deadlineLabel: p.deadlineLabel,
        why: p.why,
        onHold: p.onHold || null,
        steps: p.steps.map(function (s, i) {
          return {
            date: s.date,
            pretty: pretty(s.date),
            text: s.text,
            mins: s.mins,
            n: i + 1,
            past: fromDate ? dayNum(s.date) < dayNum(fromDate) : false,
            today: fromDate ? s.date === fromDate : false
          };
        })
      };
    });
  }

  return {
    DATA: DATA,
    buildDay: buildDay,
    ladder: ladder,
    bucketOne: bucketOne,
    bucketTwo: bucketTwo,
    weeklyRemake: weeklyRemake,
    dmsThisWeek: dmsThisWeek,
    projectStepsFor: projectStepsFor,
    warningsFor: warningsFor,
    heldProjects: heldProjects,
    parseActionItems: parseActionItems,
    classifyActionItems: classifyActionItems,
    projectName: projectName,
    util: { dayNum: dayNum, isoOf: isoOf, dow: dow, weekStart: weekStart, addDays: addDays, daysBetween: daysBetween, pretty: pretty, shortDate: shortDate },
    MAX_ROSTER_ACTIONS_PER_DAY: MAX_ROSTER_ACTIONS_PER_DAY,
    FOLLOW_UP_DAYS: FOLLOW_UP_DAYS
  };
});
