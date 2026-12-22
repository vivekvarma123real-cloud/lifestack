# LifeStack frontend performance audit

## Scope and test method

Local Next.js 16.2.1 production exports (Webpack), Chrome, Lighthouse 12.8.2 and Playwright. Production source was copied into isolated directories without environment secrets. The initial build failed Next's page export check. The baseline copy made only the required localDateString helper private. The optimized version also keeps it private. TypeScript and all 12 static generation steps passed.

The browser harness used isolated storage, a synthetic session and intercepted API requests. No live account, backend migration, deployed configuration or real persistence was tested. The authenticated workload contained 35 goals, 350 milestones, 3,650 daily logs, 3,650 exam logs and 90 days of 24 habits. The Job Prep production gate remained in place.

### Lighthouse mobile simulation

Fresh visits without the authenticated fixture. Remote Google font requests and the mock API were blocked in both builds. The baseline used fallback text when external fonts were unavailable. The optimized app serves Inter locally. One run per configuration except three compressed tracker pairs, so CPU load and timing variance can affect results. Compare within a row. Performance and accessibility scores are out of 100. Lower times and layout shift are better.

| Delivery and page | Performance | Accessibility | LCP (s) | CLS | Blocking time (ms) |
|---|---:|---:|---:|---:|---:|
| Plain home | 42 → 48 | 93 → 100 | 6.81 → 5.48 | 0.018 → 0.018 | 3409 → 3262 |
| Plain habit-tracker | 52 → 63 | 90 → 100 | 6.63 → 5.99 | 0.003 → 0.003 | 718 → 561 |
| Gzip home | 64 → 65 | 93 → 100 | 3.18 → 2.98 | 0.018 → 0.018 | 2320 → 2145 |
| Gzip habit-tracker 1 | 83 → 74 | 90 → 100 | 2.99 → 3.44 | 0.003 → 0.003 | 415 → 617 |
| Gzip habit-tracker 2 | 76 → 59 | 90 → 100 | 3.66 → 3.54 | 0.003 → 0.003 | 499 → 2424 |
| Gzip habit-tracker 3 | 79 → 84 | 90 → 100 | 3.26 → 2.91 | 0.003 → 0.000 | 525 → 428 |

The **compressed tracker median regressed** from 79 to 74, with median LCP rising from 3.26 to 3.44 seconds and blocking time from 499 to 617 ms. Pair 2 ran the optimized export first, then pair 3 reversed that order in the same Chrome session. The 59–84 spread and a large blocking-time outlier warrant further device profiling. No tracker startup improvement is established. The compressed home score changed only slightly. The performance target of 90 and LCP target of 2.5 seconds remain unmet. The plain runs used the first optimized production export, while gzip runs used the final build after cleanup guards and a goal-log indexing change.

Automated accessibility checks do not certify accessibility. The zoom restriction and the preview control's accessible-name mismatch were corrected. CLS was below 0.1 on both original test pages. Total blocking time is a lab diagnostic, not field INP.

### Initial route cost

Same 1366 × 768 Chrome harness, 1.5 seconds after load. JavaScript sizes sum gzip-compressed local scripts requested by each route, in KiB. These are calculated sizes, not measured network transfer. Blur counts measure elements with a computed backdrop filter, not GPU layers. Measurements were taken before the final late-read guards and separate goal log optimization.

| Route | JS before | JS after | Backdrop filters before → after |
|---|---:|---:|---:|
| home | 209.1 | 181.5 | 11 → 1 |
| login | 177.9 | 178.5 | 4 → 1 |
| choose | 126.9 | 127.4 | 0 → 0 |
| battle-manual | 129.0 | 129.7 | 1 → 0 |
| introspection | 178.0 | 178.6 | 2 → 0 |
| goal-planner | 214.3 | 215.1 | 1 → 0 |
| exam-planner | 240.6 | 127.1 | 0 → 0 |
| habit-tracker | 214.2 | 214.9 | 8 → 1 |
| exam-planner?mode=competitive | 240.6 | 242.2 | 1 → 1 |
| exam-planner?mode=jobprep | 241.7 | 157.3 | 0 → 0 |

Landing feedback and planner modules load when needed. The competitive dashboard and several other routes gained a small amount of script. The large saving on the chooser does not apply to the fully loaded competitive view.

### Interactions

The tracker test ran 12 alternating clicks on one checkbox in December week 3 with 168 displayed habits. Median elapsed time from a scripted click through two animation frames was 58 ms before and 50 ms after. The final count returned to 0/168. This small single run includes frame scheduling. It cannot establish an INP percentile, sustained frame rate or a statistically reliable improvement.

Production checks passed for all five system entry points, home, login, system selection and both planner modes. No uncaught page errors or matching hydration warnings were recorded in that run. Additional checks covered all seven day cards with a stationary rail, collapse and expand, 0 → 1 → 0 completed, week switching, year and category menus in both themes, Escape, the category modal, mobile drawer, deferred feedback field, login tabs and password visibility. No document overflow was detected at 375 × 740 on home, login or the tracker with reduced motion.

The final build also passed a Battle Manual page turn, editing and reading a synthetic reflection, rendering 35 goal cards, displaying a 30-session goal log and switching between competitive exam tabs.

## Findings and files changed

- **Repeated backdrop filtering and paint work** — `app/globals.css`, `app/layout.tsx`, `app/landing.module.css`, `app/login/auth.module.css`, `app/login/page.tsx`. Kept focal glass surfaces, reduced stacked blur, added low-capability and reduced-motion fallbacks, removed unused seasonal animation rules, moved mesh motion to transforms and coalesced login pointer writes. Replaced the blocking external font sheet with `app/landing-font/inter-latin-wght-normal.woff2` and `app/landing-font/Inter-LICENSE`. Kept the local Plus Jakarta Sans, existing illustrations, icons and theme.
- **Landing startup work** — `app/page.tsx`, `app/DashboardPreview.tsx`, `app/FeedbackPanel.tsx`, `lib/feedbackDb.ts`. Deferred feedback UI and its dropdown until near the viewport, requested the ten displayed records, isolated typing state, paused offscreen hero decoration and cleaned up timers and listeners. Other feedback callers retain the unbounded default.
- **Habit updates** — `app/habit-tracker/page.tsx`, `app/habit-tracker/Analytics.tsx`, `app/habit-tracker/tracker.module.css`. Reused unchanged day entries and counts by category-array identity, stabilized callbacks and memoized cards. Progress fills use transforms. The parent and analytics still update when totals change. Preserved week calculations, copy logic and storage writes.
- **Goal history** — `app/goal-planner/page.tsx`, `app/goal-planner/log/page.tsx`, `lib/goalsDb.ts`. Parallelized independent client reads and grouped records by goal. Indexed log dates and months, reused sorted lists, isolated unchanged cards and cleaned up animation and feedback timers.
- **Battle Manual and Daily Introspection** — `app/battle-manual/page.tsx`, `app/introspection/page.tsx`. Removed filters on near-opaque bars, made page flip timers cancellable, isolated unchanged editor blocks and ignored late loads after navigation.
- **Exam and Job Planner** — `app/exam-planner/page.tsx`, `app/exam-planner/CompetitiveExamPlanner.tsx`, `app/exam-planner/job-prep.tsx`. Split the heavy dashboard from the chooser, replaced repeated history scans with date lookups, memoized the heatmap, paused hidden countdown work and cleaned up subscriptions. Removed route-level forced service worker unregistration.

## Remaining concerns

- First visits still pay for framework startup, hydration and client session checks. The tracker waits for client mounting. Profile the largest paint and long tasks on the deployment host before considering rendering or auth-boundary changes.
- Large habit stores still incur full serialization, local storage writes, synchronization and potential full refreshes from realtime updates. The goal log still renders all history entries. Profile real workloads before changing persistence or virtualizing rows.
- No runtime dependencies were added. No project dependency was removed without evidence of safe removal. Existing static-export middleware and stale Browserslist warnings remain. Verify hosting compression, cache behavior and service worker upgrades on the deployment host.
- Physical low-end Android, iOS, older laptops, Firefox, Safari and Edge remain unverified. No sustained 60 FPS or field INP claim. Test real sign-in, cross-device sync, offline installation and the gated Job Prep internals separately with designated test accounts.

