# Task: Build the Grade 12 learner journey in ApplyReady

## Context
This repo (EasyApply, brand name ApplyReady) is a Vite + React 19 + TypeScript + Tailwind 4 site on Firebase. Today it sells CV and university-application packages through a cart. There is no router and no user accounts (orders use anonymous auth). The app lives in `Home/`, the real entry point is `src/main.tsx`, and brand tokens are in the root `index.css`. The root `index.tsx` is a leftover from a design tool; leave it alone.

We are adding a free, guided journey that takes a South African school leaver from their marks to submitted applications and funding. University students and job seekers get their own journey later: design the profile so they can be added, but do not build them now.

Reference project (my own, public): https://github.com/christianmoodly-hub/GovTechHackathonSolution
Clone it outside this repo and reuse logic and data from it. It is an Expo/React Native app, so port logic, not screens.

## How to work
1. Read both codebases first.
2. Reply with a short plan: routes, data model, files, open questions. Wait for my approval.
3. Build one phase at a time and stop after each so I can test it.

## Rules
- Keep the existing shop, cart, orders and brand look working.
- Mobile first. Most users are on phones with limited data. Lazy-load the journey and never ship the whole catalogue to the browser.
- Never invent admission requirements, dates, fees, institutions or bursaries. Every such record needs `sourceUrl` and `verifiedOn`. If data is missing, the UI says "Not yet checked" and links to the official page.
- Never tell a learner they are accepted or guaranteed. Say "You meet the published minimum" and explain that places are limited.
- Work out eligibility with plain, unit-tested code, not an AI model.
- Save progress after every step so a learner can return later.
- Plain, encouraging English. No dead ends: every "not eligible" result shows a next step.

## Journey
1. **Entry.** A clear "Finished matric? Start here" path on the home page.
2. **Account.** Google or email sign-in. Ask date of birth. Under 18: get parent or guardian consent before collecting marks, location or documents.
3. **Where are you now?** Grade 11 / Grade 12 waiting for results / have final results / upgrading. Use this to choose which marks to ask for (Grade 11 final, preliminary or NSC final) and label provisional results as provisional.
4. **Marks.** The learner enters subjects and percentages, using the full NSC subject list including all home and additional languages. They can also upload their statement of results or report.
5. **Results.** Show the NSC pass level, then courses in groups: "You meet the minimum", "Close" (say exactly what is missing), "Not yet" (show other routes: higher certificate, TVET, rewrite or upgrade) and "Not yet checked".
6. **About you.** A short questionnaire (interests, work environment, people vs. tasks, indoors vs. outdoors), about 3 minutes. It re-orders matches and explains why. It never hides a course the learner qualifies for.
7. **Shortlist.** Learner saves courses.
8. **Institutions.** Show where each course is offered, filtered by distance. Ask for browser location with a town picker as fallback. Include distance learning.
9. **Funding.** NSFAS plus bursaries matching the field of study. Show only open ones by default, with closing dates and a link to the source.
10. **My plan.** For each chosen course: required documents, application fee, closing date, official application link, and status (to do / submitted / offer / declined). Add funding tasks and next steps after an offer (registration, accommodation).
11. **Help option.** "Let ApplyReady apply for me" adds the existing `uni-1` or `uni-5` package to the cart, prefilled. Make clear this service fee is separate from institution fees. Everything else stays free.

## Timing states (drive these from dates in the data)
The 2026 NSC results are due 11-12 January 2027, many 2027 application dates have passed, and NSFAS 2027 applications have closed. For closed items, show "Closed" and what can still be done (institutions with confirmed late applications, TVET intakes, preparing for 2028). Do not send anyone to CACH; confirm the current status of any central application service from an official source.

## Data
Read this before designing the matching.
- `output/occupation_details.json` (1,432 occupations) gives only general entry levels such as "NSC Bachelor Admission". It has no APS or subject minimums, so it cannot decide course eligibility. Use it for career information only.
- `output/providers.json` has 89 records, many of which are not institutions (the "SGB ..." entries). It has no TVET colleges, is missing some universities (for example UCT), and only 22 records have a street address. Do not use it as the institution list.
- `output/bursaries.json` (1,141) is old: most closing dates have passed. Re-run `bursary_scraper.py`, drop expired entries, and show our own short facts with a link to the original rather than copying descriptions.

So create:
- `institutions`: name, type (university / university of technology / TVET / distance), campus, town, province, latitude, longitude, application URL, fee, closing date, late-application status, source, verified date. Store coordinates once; no geocoding while the app runs.
- `programmes`: institution and campus, name, qualification level, field, linked occupation codes, scoring method and minimum score, required subjects and minimums, extra tests (for example NBT), closing date, source, verified date.

Universities calculate APS differently, so scoring is a separate function per institution. `mobile/utils/aps.ts` (best six levels, no Life Orientation) is only a general indication; do not use it to decide eligibility.

Start with 3 institutions (ask me which) and about 10 popular programmes each, from their current official prospectuses. Give me an import script and a file format that a non-developer can check and edit.

National minimums for the pass level (verify against the official gazette and Umalusi rules before coding): Higher Certificate, Diploma and Bachelor's each need 30% in the institution's language of teaching; Diploma needs 40% in four 20-credit subjects; Bachelor's needs 50% in four 20-credit subjects. Life Orientation does not count towards the four. The NSC itself has separate pass rules, so check those too.

## Reuse from the reference repo
- `mobile/questionnaires/` (`jobFit`, `careerChoice`, `domains`, `scoring`, `resolve*`) and the matching text in `mobile/i18n/questionnaires/`
- `mobile/questionnaires/subjectPackage.ts` as a starting point only; its subject list is incomplete
- the `distanceKm` function in `mobile/services/providerGeo.ts`
- `bursary_scraper.py`, `models.py`

## Privacy and security (POPIA)
- Collect only what a step needs. Do not ask for an ID number or ID copy until the learner is preparing an actual application.
- Show a plain-language privacy notice and record consent, including guardian consent.
- Firestore and Storage: users read and write only their own data. Catalogue collections are public read, no client writes. Test these rules with the emulator. Keep the existing `orders` rules.
- Let users delete their account, data and files.
- No personal data in URLs, logs or analytics.

## Phases
1. Routing, accounts, consent, profile, manual marks, pass level, security rules.
2. Institution and programme data, eligibility matching and results screen.
3. Questionnaire, shortlist, distance filter.
4. Funding and "My plan", link to the cart.
5. Document upload reading: a server function extracts marks, and the learner must check and confirm them before they are used. Keys stay on the server. Tell me the running cost before building it.

For each phase: unit tests for the rules, `npm run build` passing, a check at 360px width, and short test steps for me.
