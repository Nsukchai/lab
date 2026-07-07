# Lab — Clinical Pathology Workflow Coordinator
### Client Pitch & Project Status

*Prepared: 2026-07-07 · Working prototype*

---

## 1. What it is (the one-liner)

**Lab is a single-screen coordinator for a clinical pathology lab.** It walks a
specimen from the moment it's received, through virology and immunology testing,
to final pathologist sign-off — with a full audit trail and a print-ready report
at the end.

The pitch is *workflow, not paperwork*: one place where intake staff, lab
technicians, and the pathologist each see exactly the queue that belongs to them,
and nothing falls through the cracks between them.

---

## 2. What works today (demo-ready)

Everything below is live and clickable in the prototype right now:

| Capability | What the client sees |
|---|---|
| **Specimen intake** | Register a new specimen, auto-assigned a `LAB-2026-###` accession ID, with an instant print-ready intake receipt / barcode label. |
| **Role-based queues** | Switch between Intake, Virology, Immunology, and Pathologist views — each role only sees its own work queue, so no one wades through work that isn't theirs. |
| **Testing desks** | Virology & Immunology desks with structured result entry (result + notes), pre-filled from any prior result so nothing is re-keyed or lost. |
| **Pathologist sign-off** | A dedicated review queue — the accountability gate. Finalize or reject with a reason, producing a locked clinical report. This is the step that turns data into a releasable result. |
| **Status Board** | The dashboard's home view: the live queue of everything currently *In Progress*, so the shift lead sees at a glance what's moving and what's stuck. |
| **Database** | A full searchable specimen registry with status filtering, plus at-a-glance totals (Total / Completed / Rejected). |
| **Audit timeline** | Every state change is time-stamped and attributed — who did what, when. |
| **Clinical report** | Print-ready report with patient, specimen, submitter, and per-test results. |
| **Export** | One-click export of the registry — CSV for data, or a clean print-to-PDF report — filterable by status and date range. |
| **Polish** | Inter typeface, draggable light/dark theme toggle, editable user profile, responsive layout. |
| **Simulation Mode** | A tucked-away panel (top-right toggle) that fabricates specimens, runs assays, and auto-signs-off on demand — so you can fast-forward the workflow live without touching real controls. |

**Demo footing:** ships with 5 realistic seed specimens spread across every
workflow stage — received, in testing, awaiting sign-off, finalized, and
rejected — so the app tells its whole story the moment it opens.

---

## 3. How it's built (and the honest limitation)

- **Pure front-end**: vanilla HTML / CSS / JavaScript. No build step, no server,
  no dependencies. It opens by double-clicking a file or serving a folder.
- **Storage is the browser**: all data lives in the browser's `localStorage`.

This is the single most important thing to be honest about in the room:

> **This is a working prototype, not a production system.** It proves the
> workflow and the experience end-to-end. It does not yet have a shared
> database, real user accounts, or a server — so today the data lives on one
> machine, in one browser.

That's a *feature* for a pitch (zero setup, instant demo, nothing to install)
and a *known gap* for production (see the roadmap). Naming it first builds trust;
letting a client discover it builds doubt.

---

## 4. What's intentionally out of scope (for now)

Being explicit here prevents the "but does it…?" trap:

- **Multi-user / real-time sync** — one browser today; a shared backend is Phase 1.
- **Authentication & real access control** — the role switcher and the profile /
  logout controls are *simulated* for the demo, not enforced by a login. Real
  auth is Phase 1. (The pathologist sign-off gate exists in the flow, but nothing
  yet *stops* an unauthorized user from clicking it — that enforcement is Phase 1.)
- **PHI / compliance hardening** — patient data is currently stored in plaintext
  in the browser. Fine for a demo with synthetic data; a HIPAA / PDPA path is
  required before any real patient information.
- **LIS / analyzer integration** — Simulation Mode is exactly that, a simulation,
  not a real instrument interface.

---

## 5. Roadmap to production

A credible three-phase path the client can react to:

**Phase 1 — Make it real (multi-user backbone)**
Shared backend + database, real user accounts, and role-based access control so a
whole lab can use it at once — and so the pathologist sign-off gate is *enforced*,
not just simulated. *This is the "is it real software?" milestone.*

**Phase 2 — Make it safe (compliance)**
Encryption at rest/in transit, audit-log immutability, data retention, and the
compliance controls (HIPAA / local PDPA) needed to touch real patient data.

**Phase 3 — Make it connected (integration)**
Interfaces to real lab analyzers and/or an existing LIS/EMR, plus barcode
scanner input and label-printer output.

---

## 6. My recommendation before you pitch

**Pitch it. It's ready as a prototype — don't build more first.**

The backend, auth, and tests are *post-buy-in* work; building them now spends
effort the client hasn't asked you to spend and delays the conversation. What
moves the needle before the meeting is not code, it's **demo hygiene**:

1. **Rehearse one clean happy path** — intake → run virology → run immunology →
   pathologist finalizes → show the printed report. That single flow is the
   entire value proposition; make it smooth. Land hard on the sign-off: it's the
   moment a draft becomes an authorized, locked result.
2. **Reset to seed data right before you present** so the numbers and queues look
   deliberate, not leftover from testing. (Simulation Mode → Reset DB Seed.)
3. **Lead with section 3's honesty** — "working prototype, here's the roadmap" —
   so the localStorage limitation is your framing, not their objection.

Two small visible rough edges are worth a 20-minute polish pass *if* you have
time, but neither is a blocker: a stale detail panel can linger after a search,
and the "view report" action doesn't yet respect the active role. Everything
else on the happy path is solid.

---

*Bottom line: the story is complete and demonstrable end-to-end. The gap between
this and production is well-understood and phaseable — which is exactly what a
client needs to see to say yes to Phase 1.*
