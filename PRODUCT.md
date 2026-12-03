# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React 19 + TypeScript, no other runtime dependencies. Static synthetic data, no backend. Single page (`index.html` → `src/main.tsx`). Deploy target: GitHub Pages (`/mdb-brote/`).

## Users

Primary user: the founder or growth lead of a specialty-coffee subscription brand who opens the tool in the morning to decide what to fix today.

Secondary audience: portfolio visitors and prospective clients who need proof that the studio can design and build product/data UI, not only brand sites.

## Product Purpose

Brote shows the subscription journey as a live transit line. Visitors travel Web → Tasting → Plan → Pay → Subscribed; the station where people are lost lights up with a delay, the bulletin prices the loss in euros, and diversions (actions) visibly change the line when switched on. Success for the demo: a visitor understands the problem in under 10 seconds without instructions and plays with at least one diversion.

## Positioning

Not a KPI dashboard. A service bulletin plus a live line map: it says which station is delayed, what it costs, and which diversion fixes it.

## Operating Context

Single screen, no tabs. Read the bulletin → watch the jam at Pay → open the likely cause → switch on diversions → scrub the day. All figures are synthetic; nothing is live or connected to a real store. EN/ES toggle (portfolio convention).

## Capabilities and Constraints

Built:

- Service bulletin sentence with an inline draggable day (pointer drag or arrow keys).
- Live line map: canvas particles per visit, drop-offs per station, jam before Pay on delayed days.
- Likely-cause evidence (conversion by device, Apple Pay failure rate), opened from the bulletin or the Pay station.
- Three diversions ranked by €/month, each with its own track change: Pay restored, pause siding, Guji feeder line.
- Monthly timetable (day status: good / delay / no data) and figures row (visits, new subs, cancellations, conversion, MRR).
- One model (`src/model.ts`) drives every number so they reconcile.
- Vertical line layout under 720 px; reduced-motion support.

Removed from the first version on purpose: tabs, origin/SKU table, live event feed, KPI cards, what-if sliders.

Constraints:

- No real APIs, auth or billing.
- No dark + lime card-grid look.

## Brand Commitments

- Name: **Brote** (specialty coffee · subscription). Fictional brand with its own identity, not the studio's.
- Product voice: clear, calm, specific — a sharp analyst, never hype.
- Visual language: transit wayfinding — midnight enamel, line colours, IBM Plex, 45°/90° geometry.

## Evidence on Hand

No real customer data, third-party logos or live metrics. All numbers are invented and labelled as synthetic on the page.

## Product Principles

1. Diagnosis before decoration — the screen answers "what should I fix?"
2. Money as the unit of priority — loss and diversions speak in €.
3. One leak, one story — one delayed station, not a wall of equal charts.
4. Playable truth — the day, the diversions and the evidence all work, and the numbers reconcile.
5. Coffee business, not generic SaaS — tasting test, subscription, pause and origin campaign stay in the story.
