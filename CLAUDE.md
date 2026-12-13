# CLAUDE.md — Apex Recruitment Agency

Read this first. It explains what the project is, how the pieces fit, and the rules to follow.
> **Structure note (verified 2026-12-13):** this repo is **flat** — all `*.html`, `*.js`, `*.css`, `*.sql` live in the **project root**. The old `site-home/`, `crm/`, `client-builder/`, `team-refactor/`, `tools/` folders and a `DESIGN.md` / `RUN_ME_ALL.sql` are **not present** here. If they reappear (re-exported repo), re-check the folder map before trusting it.

## Who and what
- **Apex Recruitment Agency** (Egypt). Owner: **Mahmod Roshdy**, non-programmer, Egyptian Arabic speaker, works mostly from his phone.
- Business: Apex sources and screens candidates for client companies (mostly call-center / customer-service jobs). A team of recruiters finds candidates, they apply through our site, we interview, send to the client, and earn commission when a hire completes the guarantee period.
- Facebook page "Apex Recruitment Agency" (~5K followers) is the main traffic source. Business WhatsApp: 01115634954.

## Talking to the owner
- Reply in **Egyptian Arabic**, short and practical, no jargon. He is non-technical: explain what to click/paste, never assume he can edit code.
- In Arabic always say **"ايجينسي"**, never "وكالة".
- Any script/video text: write **both Arabic and English**.
- Candidate-facing text is **English** (site also has AR/EN via `data-ar` / `data-en`).
- Never ask him to paste secrets (keys, passwords) in chat. Never put secrets in files you send back.
- Send back only the files you changed. Ask before changing anything on the live site.
- No invented testimonials, earnings, or guaranteed hires/salaries. Don't claim applying is "free" for candidates. Personal phone number is never public.

## Architecture
| Layer | What |
|---|---|
| Public site | Static HTML on **GitHub Pages**, domain `apex-ra.com`. No build step except job pages (see below). |
| Backend | **Supabase** (Postgres + Auth + Storage + Edge Functions). Plain SQL files are run by the owner in the Supabase SQL editor. |
| Offers data | Google Sheet "Apex_Offers_Sheet", tab `Offers`, columns A–P: Status, Company, Position, Work Mode, Location, Salary / Package, Working Hours, Experience, Language and Level, Graduation Status, Nationality, Age, Transportation, Interview, Link, Notes. The site reads it as CSV (gviz). |
| Job pages | `build-jobs.mjs` (run by the `.github` Action on `jobs.yml` schedule) fetches the CSV and commits `jobs/`, `employers/`, `sitemap.xml`. |
| Commission sheet | Separate Google Sheet synced from the `commissions` table. |

## Folder map (what lives where) — **flat, root level**
- **Public site pages (root)**: `index.html`, `offers.html` (candidate applies here), `job.html`, `joblinks.html`, `companies.html`, `company.html`, `blog-*.html`, tools for job seekers (`cv.html`, `cv-templates.html`, `salary-calc.html`, `scam-check.html`, `english-test.html`, `interview-*.html`, `readiness.html`, `match.html`, `remote.html`…), `recruiter-guide.html`, `ads.html` (internal, noindex).
- **Internal system / team app (root)**: `team.html` + `team-*.js` modules (home, app, candidate, org, followup, report, promo, voice, feedback, tools), `commission.html`, `chat.html`, `interviews.html`, `ops.html`, `stats.html` + `owner_stats.sql` (owner dashboard).
- **SQL migrations (root)**: `client_portals.sql`, `client_portal_funcs.sql`, `client.html` + `CLIENT_PORTAL_README.md` (client portal, part 1 — **built, not yet committed**); `promotions.sql` (levels / badges / challenges / seasons / shoutout wall / records hall); `comm_2.sql` (commission rates from sheet); `join_1.sql` (team applications); `auto_report.sql` (daily digest); `archive_stale.sql`, `interview_bank.sql`, `error_log.sql`, `promo_test.sql`, `sql-check` / `data-check` / `system-check` pages for QA.
- **`config.js`** holds the public Supabase URL and anon key (anon key is public by design — **never** add the service_role key).

## The flow end to end
1. Offers are added to the Google Sheet (Status = Active shows on site).
2. A recruiter shares an offer link with **their own code**: `https://apex-ra.com/offers?job=<id>&ref=<recruiter code>`.
   - `<id>` = djb2 hash of `company|title|location` lowercased (`jobId()` in `offers.html`).
   - `src=fb` marks Facebook traffic. **A `ref` is required to apply**: without it the form says the recruiter code is required. Facebook posts must carry a `&ref=`.
3. Candidate fills the form (+ voice recording) → RPC `submit_application` creates a row in `applications` assigned to the recruiter who owns the code.
4. Status pipeline: `new → contacted → interview → accepted → validated → hired`, plus `rejected`, `no_answer`, `awaiting_client` (waiting for the company's reply).
   - **`hired` can only be set by the owner** (trigger `a_owner_only_hired`).
5. On hire, a row is created in `commissions` (split between recruiter / senior / team leader / unit manager, `due_date` after the guarantee period `terms_days`, `client_paid`, `resigned_at`).
6. Notifications go to `notifications`; voice answers are reviewed by AI (`evaluate-voice`, `ask-apex` edge functions).

## Roles (`profiles.role`)
`owner`, `admin`, `unit_manager`, `team_leader`, `senior_recruiter`, `recruiter`. Each recruiter has `ref_code`; `parent_id` builds the team tree. Helpers: `is_boss()` (owner/admin), `my_role()`, `my_team()`.

## Database rules (important)
- RLS is on everywhere. **RLS enabled with no row-level policy = nobody sees rows via direct table access.** The project's pattern is: `revoke all ... from public, anon` + `grant` to the role that needs it, and route all business logic through **security definer** RPCs. Many tables (e.g. `client_portals`, `promotions` tables) have **no row policies by design** because reads/writes only happen inside security-definer functions that enforce the role check. Don't "fix" this by adding naive policies unless a table is read directly by an RPC-less client.
- Business logic goes in **security definer RPCs** with a fixed `search_path` and an explicit role check inside. Always `revoke ... from public, anon` then `grant ... to authenticated` only where needed.
- End SQL files with `notify pgrst, 'reload schema';`. Make files **idempotent** (`if not exists`, `create or replace`, `drop ... if exists`).
- Pass the right types to functions (a `timestamp` is not auto-cast to `date`). (Historic bug: `date_trunc(...)` returned timestamp where `date` args were expected — fixed in `promotions.sql`; see commit `fd8e62c`.)
- Test SQL before delivering: a local Postgres 16 harness works (stub `auth.uid()` via `request.jwt.claim.sub`, load the base template, then the migration, then call each RPC as each role).

## Frontend rules
- Static HTML, no frameworks; keep each page self-contained. Works at 390px phone width with no horizontal scroll; light and dark both work.
- Test with Playwright (page errors, overflow at 390 / 1200, both themes) before delivering.
- Offers cards and the apply form live in `offers.html`; do not break `?job=`, `?src=`, `?ref=` handling or the localStorage keys (`apexRef`, `apexSrc`, `apexTok`).
- Visual identity: dark-first, single red accent, Cairo / IBM Plex Sans Arabic, token-based. (A standalone `DESIGN.md` is not present in this export — match the existing `team.css` / `tools.css` tokens when building new pages.)

## Recently built / in progress
- **Done & committed**: ads generator (`ads.html`, daily FB posts + manual offer picking, ref-code field); recruiter guide rebuilt; `awaiting_client` status; commission sheet sync; training batch; referral hardening. **Promotions / shoutout wall / records hall / team seasons / TL→UM approval** built (commit `60bba7f`); `promotions.sql` bugs fixed (`fd8e62c` + `fe38b7c`): date cast fixed, trigger uses `perform`, owner-only `promo_sweep`/recalc + `promo_read`/`recent_shoutouts` definer read functions.
- **Client portal (part 1)** — **built but not yet committed** (untracked: `client_portals.sql`, `client_portal_funcs.sql`, `client.html`, `CLIENT_PORTAL_README.md`). Company opens a private `client.html?t=<token>` link, sees only its candidates (name/age/region/level/experience — **no phone/email**), Accept/Reject/Hold with a required reason code. Tables `client_portals` / `client_shares` / `client_events`; token stored SHA-256 hashed; decisions immutable; uses `awaiting_client`. Test on a scratch Postgres before touching prod.
- **Working (uncommitted, in git status)**: `owner_stats.sql` + `stats.html` modified.
- **Growth-to-500-recruiters program** (spec in docx `مواصفات Claude Code نمو Apex لـ 500 ريكروتر`, 5 phases; phases ship & test one at a time):
  - **Phase 1 DONE & COMMITTED**: `join_2.sql` (tables `recruiter_leads` + `message_templates`; RPCs `submit_recruiter_lead`, `recruiting_funnel()`, `stale_leads()`, `lead_link_profile()`), `join.html` (rebuilt Red-Black onboarding form), `recruiting.html` (funnel & leads management dashboard).
  - **Phase 2 (Doc Item 3 "أحضر عشرة") DONE & COMMITTED**: `recruit.sql` (tables `reward_settings` + `recruit_rewards` + `recruit_audit`; RPCs `earn_recruit_rewards()`, `save_reward_settings()`, `recruit_rewards_named()`, `recruit_stats()`, `pay_recruit_reward()`), `team-app.js` (tab "أحضر عشرة" with referral link `join?rr=`, stats, rewards table, owner settings). Owner ran `join_2.sql` and `recruit.sql` in Supabase.
  - **NEXT UP → Phase 3 (Doc Item 4 & 6)**: الأكاديمي (تدريب داخل السيستم: `courses`, `lessons`, `quiz_questions`, `lesson_progress`, `submit_quiz`, gate before ref_code activation, `cert?id=` public certificate) + Content Kit (حقيبة محتوى يومية `kit.html` with auto `&ref=` links, canvas image/caption generator, recruitment post templates).
  - **Future Phases**: Phase 4 (Team Leader Dash `team-dash.html` + Quality protection `quality.sql`), Phase 5 (Public profile `r?` + Hall of Fame `hall.html` + WhatsApp bot).
- **Not built**: promotions auto-cron (sweep is owner-on-demand, not scheduled); a full candidate-facing multi-language toggle.

## Working checklist for any task
1. Read the relevant files before editing; match existing patterns.
2. Make the smallest change that solves it.
3. Test (SQL on the local harness, pages with Playwright).
4. Deliver only changed files + a 3-line Arabic summary: what changed, what the owner must do (e.g. "run this SQL in Supabase"), what was tested.
