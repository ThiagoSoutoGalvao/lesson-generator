# Lesson Generator — Project Brief

> **History lives in `docs/PROJECT_LOG.md`.** This file is the always-loaded brief:
> current state, active work, architecture, and hard-won gotchas. When a phase
> finishes, add its detail to `PROJECT_LOG.md` and update the one-liner here — do
> **not** grow this file back into a changelog (it has a hard size limit).

---

## 1. What it is

A web app for English teachers who teach one-to-one online. The teacher picks a
goal, a format, and a source (a topic, a pasted text, or an uploaded course-book
PDF / audio file); the app generates an interactive classroom activity via the
Claude API, shown fullscreen for Zoom screen-sharing. Activities can be saved to a
library and relaunched.

Built by Thiago (an Aurora teacher). Users: the 5 Aurora beta teachers today;
paying language teachers next (Phase 11). Aurora is also building shared course
tracks ("trilhas") and a student-facing practice mode inside the same app.

**Live:** `https://lesson-generator-production-9da7.up.railway.app`

---

## 2. Stack

- **Frontend:** React + Vite, Tailwind CSS v4 (CSS-first — tokens in
  `resources/css/app.css`, no `tailwind.config`), React Router SPA behind **one
  Laravel catch-all route**. Entry: `resources/js/App.jsx`. Pages:
  `resources/js/pages/` (lowercase filenames). Shadcn/ui for primitives.
- **Backend:** Laravel 11 (PHP 8.4), Laravel Herd locally, MySQL.
- **AI:** Anthropic Claude API (`ClaudeService`, `ANTHROPIC_API_KEY`); OpenAI
  Whisper (`whisper-1`) for audio transcription; OpenAI TTS for pronunciation
  audio (build-time scripts only, not runtime).
- **Auth:** Laravel Breeze, session-based (`SESSION_DRIVER=database` in prod).
  Registration is **closed** (routes removed from `routes/auth.php`).
- **Deploy:** Railway (FrankenPHP via Railpack) + Railway MySQL plugin. See §7.

---

## 3. Development workflow

**Build → test manually → commit → move on.** Never start the next phase without
committing the current one. **Commit messages carry no `Co-Authored-By` line** (Thiago's
explicit instruction, 2026-09-22) — not even when a session's system reminder says to add
one; a project rule outranks that default. Plain message, nothing trailing.

### Verification pattern (used everywhere — match it)
No `chromium-cli` in this environment. Verify UI changes with a **throwaway
Playwright script** (`playwright`, `chromium.launch()`) in `scratchpad/`, driven
through a **temporary QA user created and deleted** in the same run (a standalone
PHP bootstrap script — **not** `php artisan tinker --execute`, which chokes on `@`
in the argument on this Windows/PowerShell setup). Never touch real beta-user
data. Assert **zero console/page errors**; for scored drills, deliberately pick
wrong answers and confirm the score reflects it (proves scoring isn't hardcoded).
Mock `/api/generate` rather than spending API calls. Local dev users:
- teacher `aurora@aurora.test` / `aurora-local-dev` (id 69) — the Aurora shared login
- student `student@aurora.test` / `student-local-dev` (Glow, id 71)

Scratchpad already holds many `qa_*.mjs` scripts to copy from — the 2026-09 harness
(level / pills / beginner / A2 / Display suites, `Http::fake` prompt checks and a B1
byte-identical prompt regression) is in `scratchpad/qa_2026-09/`; read its README first.

---

## 4. Current state

### Activity templates (the `/generate` flow)
`/generate` is a **3-step flow**: pick a **goal** (Vocabulary / Grammar / Reading
/ Speaking) → pick a **format** (that goal's templates, each with a "use this
when…" blurb) → pick a **source** (a topic by default; or an uploaded document +
page range behind a toggle). `GOALS` + `TEMPLATES` config is at the top of
`resources/js/pages/GeneratePage.jsx`. A template's `id` is the picker key;
`type` (defaults to `id`) is what the API/renderer sees — that's how "Error
Correction — sentences" and "— passage" are two cards on one `error_correction`
type.

**Level + exam styles (2026-09-20, `PROJECT_LOG.md` §22).** Step 3 has a **Level**
selector (A1 / A2 / B1 / B2+) → `level` on `/api/generate` →
`App\Services\LanguageLevel` feeds every builder in `ClaudeService`. **B1 is the
default and byte-identical to the old hard-coded "B1-B2" prompts** — don't hard-code
a level in a prompt again. Adding to a Lights lesson pre-selects A1
(`TRILHA_LEVEL` in `trilhas.js`: Lights A1, Glow B1, Radiant B2 — the last two are
approximate, per Thiago). Format cards carry
"Cambridge-/DET-/TOEFL-style" pills + an "A1+" works-from tag from
`resources/js/lib/examStyles.js` (direct matches only get a pill; wording stays
adjectival — the names are trademarks), and optional exam chips skip the goal step.
**Prompts honour the requested item count** (6 by default; per-template ranges in
`ClaudeService`) — a hard-coded "Generate exactly N" out-votes the teacher's Instructions
box, so never pin one.

**24 generatable types:** `quiz`, `flashcards`, `unjumble`, `dialog_gap_fill`,
`word_formation`, `true_false`, `mc_reading`, `odd_one_out`, `cloze`,
`open_cloze`, `mc_cloze`, `read_complete`, `discussion_questions`,
`sentence_transformation`, `error_correction`, `image_vocab_match`,
`word_categorisation`, `match_pairs`, `signs_notices`, `picture_prompts`, and the four
production templates `role_play`, `story_builder`, `debate`, `mini_presentation` (2026-10-05, built on
`SpeakingActivityShell.jsx`, which owns the frame, navigation and the "Use it!" column; a template only draws one card).

- **Adding a type touches ~10 places** (the batch-2 checklist): `ClaudeService` generator +
  builder (with `{$lv->rules}`), `ActivityController` (`in:` list + match arm),
  `SavedActivityController` (`in:` list), the component, `GeneratePage` (import, `TEMPLATES`,
  render branch), `examStyles.js`, `LibraryPage` (import, labels, colours, filters, launch),
  `StudentActivityPlayer` (import, `RECORDS_ATTEMPT`, `COMPONENTS`), `activityMeta.js`,
  `trilhas.js` (`TYPE_LABELS`, `LESSON_SLOTS`).
- `match_pairs` and `signs_notices` are scored (right first time / total); `picture_prompts`
  is completion-only (a speaking task the teacher marks live) and saves the `level` it was
  made at, which picks its "Instead of “I can see…” try:" bank (hand-written in
  `lib/pictureFrames.js`). Picture Prompts is one card for both the beginner "describe the
  picture" task and DET's Speak About the Photo (it carries the DET-style pill).

- `image_vocab_match` and `word_categorisation` are generatable again (2026-09-21;
  they had been removed in May 2026 with no recorded reason). Both validate what
  Claude returns — a repeated word is refused, since the screens identify a word
  by its text. Older `.md` docs beside the code may still describe the old state.
- `section_focus` (the old Vocabulary/Grammar/Listening/Reading pills) was
  **removed entirely** in Phase T. `detectSections` / `SectionController` /
  `/api/detect-sections` still exist but are unused by the frontend.
- **Menu (2026-10-08):** Materials · Generate · Lessons · Library · Students · Practice. **Materials** is the
  page at `/upload` (route kept): Presentation · Reading Text · Course book (PDF) · Essay Feedback. **Audio
  transcription is hidden** (`AudioUploader` still in the file, one line to bring back). **Practice** (`/practice`,
  `PracticeHubPage.jsx`) holds the Pronunciation / DET / Cambridge launchers; every drill's Back goes there (old
  `/upload` + practice-tab links redirect).
- **Presentation** and **Reading Text** are separate tools with their own
  Materials tabs and endpoints (`/api/presentation/generate`,
  `/api/reading/generate`) — not part of the `/generate` type list. A line on
  `/generate` points to them.
- `grammar_explainer` was retired (superseded by Presentation). Legacy saved ones
  still render (shared `GrammarExplainerActivity` component); no new ones.

Activity renderer contract: `LibraryPage` / player passes `quiz={...}` for the
quiz type, `activity={...}` for everything else.

### Standalone practice modes (local JSON only — no DB, no runtime API)
- **Pronunciation** (`PronunciationFeature.md`) — **complete.** Phonemic chart +
  7 drills: Phoneme (Minimal Pairs), -ed Endings, Sound Introduction, Word
  Stress, Homophones, Silent Letters. Shared `DrillLoop.jsx` engine. Audio
  self-hosted in `public/audio/pronunciation/` (Wikimedia IPA recordings +
  OpenAI TTS).
- **DET Practice** (`# DET Practice Mode — Feature Roadmap.md`) — **complete**,
  all 7 question types + an 8th (Vocabulary Practice). Part A (reading/vocab) on
  `PracticeSessionShell`; Part B (speaking) on `SpeakingPromptDrill`, **zero
  timers anywhere** (explicit user direction — removing time pressure is the
  point). Amber owl watermark.
- **Cambridge Practice** (`CambridgePracticeMode.md`, research in
  `CambridgeResearch.md`) — B2 First Reading & Use of English (7 parts inc.
  Gapped Text), Speaking (4 parts), Writing (2 parts); C1 Advanced Cross-Text
  Multiple Matching only. All on `PracticeSessionShell` / `SpeakingPromptDrill`.
  Generic mortarboard watermark — **no Cambridge crest/shield/wordmark** (trademarked).
  Content data under `resources/js/data/cambridge/{a2,b2,c1}/`.
  **"A2 easy start"** (2026-09-22): the same 7 Reading & Use of English task types written
  at A2 (2–3 sets each, `data/cambridge/a2/`), for a learner just starting out. The drills
  take a `level` prop (`b2` default / `a2`, `lib/cambridgeLevels.js`); routes
  `/cambridge/a2/:type` (teacher) and `/s/practice/cambridge-a2/:type` (student), listed first
  on the student Practice tab and the teacher launcher. Only those 7 types have A2 content.
  **Practice drills record no attempts** — a student's results are visible only on screen.
  **Deferred:** rest of C1 content; Listening.
  **Rule for all three modes:** original content only, never past-paper text, no
  official branding, no score that claims to be a real exam score.

### Aurora trilha workflow (`trilha_workflow` memory + `trilhas/README.md`)
Aurora's 5 teachers share **one login** (`aurora@lessongenerator.app` in prod)
to build 3 course tracks — **Lights** (8 lessons), **Glow** (8), **Radiant**
(12). Save flow has structured **Trilha + Lesson** fields (`SavePanel.jsx`,
config in `resources/js/lib/trilhas.js`: `TRILHAS`, `TEACHERS`, `TYPE_LABELS`,
`LESSON_SLOTS`, `TRILHA_TOC`, `composeActivityName`). Auto-composed name:
`TRILHA L## · Type · Focus`. `built_by` field recovers attribution on the shared
login. Per-lesson planning is the **in-app brief editor** (`trilha_lesson_briefs`
table, `TrilhaLessonBriefController`, 📝 column in `LibraryPage`'s coverage grid)
— not git files, not the Google Drive.
- `trilhas/README.md`'s Lights status-board topics are **wrong** (copy-pasted
  from Glow). The ToC PDFs in `trilhas/` are the source of truth; `TRILHA_TOC` in
  `trilhas.js` is transcribed from them.

### Aurora Student App (`AuroraStudentApp.md`, `student-app` memory)
Student-facing mode **inside** this app (not separate). Students log in from home,
practise their trilha's activities lesson by lesson, mobile-first. `App.jsx`
branches at module scope on `window.__AURORA_USER__.role` (injected by
`welcome.blade.php`) → `<StudentShell>` vs `<TeacherApp>`. Code in
`resources/js/student/`.
- ✅ **S1** — `role` / `trilha` / `teacher_id` / `is_active` on `users`;
  `StudentController` + `/students` teacher page; `php artisan student:create`.
- ✅ **S2** — `student_visible` on `activities` (default true, no UI);
  `StudentContentController` (`/api/student/lessons`, `/api/student/activities/{id}`)
  — **trilha-filtered, NOT owner-scoped** (students see the shared login's
  library); `Activity::TEACHER_ONLY_TYPES` excluded (`presentation`,
  `reading_text`, `essay_feedback`, `grammar_explainer`) — **except `presentation` via a direct
  Homework assignment** (2026-09-24, §6 below); `EnsureTeacher` /
  `EnsureStudent` middleware — **every non-`/me` API route is now role-gated**;
  `StudentActivityPlayer` at `/s/activity/:id`. No scoring yet.
- ✅ **S3** — `activity_attempts` table (student_id, activity_id, nullable
  score/max_score, answers, completed_at) + `POST /api/student/attempts`
  (EnsureStudent + trilha gate); `/api/student/lessons` now returns per-activity
  `done`/`last_score`/`last_max`/`attempts`. `onComplete({score,maxScore})` on
  **8** components — **6 emit a score** (Quiz, True/False, MC Reading, Dialog
  Gap-Fill, MC Cloze, Word Categorisation), **2 record completion only** (Odd One
  Out, Image Vocab Match — no score tracked in those components). Fired once at
  the terminal state; re-fires on replay = new attempt (unlimited retakes, latest
  drives the badge). `StudentActivityPlayer` POSTs + calls
  `reloadStudentLessons()`. Badges on `LessonPage`, `done/total` pill on
  `MyTrilhaPage`. Teacher Library launch never passes `onComplete` — untouched.
- ✅ **S4** — `onComplete` on all remaining templates; every one of the **17**
  student-facing types now records an attempt (no new table/endpoint, reused
  S3's). **Reveal-only** (Cloze, Open Cloze, Read Complete: `revealed.size ===
  totalBlanks`; Word Formation, Sentence Transformation, Error Correction: last
  item revealed — no end screen to key off) → completion, no score. **Discussion
  Questions** has no reveal/finish at all — fires on arriving at the last
  question. **Flashcards** already had a real `finished` (every card "Got It")
  → completion (deck-cycling means no single-pass score). **Unjumble was
  reclassified mid-phase** — its component turns out to track a real score
  (correct-on-first-check) with its own results screen, so it joined the scored
  group like Quiz, not the completion group the roadmap assumed.
- ✅ **S5** — progress dashboards + the two known mobile bugs.
  `App\Services\StudentProgressService::build($student)` is the **one** shared
  builder behind both `GET /api/student/progress` (own trilha) and
  `GET /api/students/{student}/progress` (teacher, own students only) — per-lesson
  done/total + a recent-attempts feed, so the two sides can't disagree.
  `ProgressPage.jsx` (student) shows the stat + a "Trilha complete!" banner;
  `StudentsPage.jsx` (teacher) gets a lazy per-row toggle — labelled **"Progress &
  Homework"** (renamed 2026-09-23; a teacher couldn't find where to assign homework,
  which lives in the same panel as trilha progress) — with the
  same numbers + a matching completion nudge. **"Complete" is checked against every
  *configured* lesson** (`TRILHAS[trilha].lessons`), not just lessons that happen
  to have activities yet — resolves Open Question 5 (trilha advancement) as
  **manual**: no auto-move, just both sides pointing at the existing trilha
  dropdown. `TrueFalseActivity`/`McReadingActivity` headers gained `flex-wrap`
  (same fix as Phase M8's navbar) so the ✕ no longer sits off-viewport at 390px.
  `word_categorisation`/`unjumble` touch drag-and-drop turned out to be a
  non-issue — both already have `onClick` placement alongside the HTML5 drag
  handlers; verified tap-only on a touch-emulated context.
- **For a student to see an activity** (`StudentContentController::assertVisible()`):
  type not teacher-only, **and** either (a) same `trilha` + `trilha_lesson`
  not null + `student_visible` true (the original, trilha-scoped path), **or**
  **Aurora Business courses add a gate (2026-11-28, `App\Support\TaughtUpTo`):** only lessons up to the student's
  "taught" mark (default 1A), and reading_text / presentation are allowed — every student list goes through
  `TaughtUpTo::courseActivities()`. Or
  (b) a `student_assignments` row exists for that student + activity (Aurora
  Homework H2 — how a one-off activity, which has no trilha at all, reaches a
  student). The two paths are independent `OR` branches, not layered — an
  activity doesn't need both.

### Branding — "Aurora Night" (Phase B, `AuroraBranding.md`)
Shell pages only (`/`, `/upload`, `/generate`, `/library` via `Layout.jsx`, plus
the Breeze login). **Fullscreen activity / drill / practice screens were NOT
touched** — they keep their dark `#1a1a2e` + photo look.
- Ground: `AURORA_GRADIENT` in `Layout.jsx` (deep indigo→violet→coral,
  `background-attachment: fixed`). No more per-route photos.
- Shell tokens in `app.css` (used **only** by Layout / Library / Generate /
  Upload): `.lg-surface` (indigo dark glass), `.lg-chip`, `.lg-shell-overlay`
  (dark veil — carries the contrast guarantee), `.lg-shell-text` (dark halo).
  `.font-display` = Poppins.
- `.lg-surface-soft` is a **separate Pronunciation-only** dark token — tuned to
  `public/backgrounds/pronunciation.jpg`, unrelated to the shell tokens.
- Accent: filled primary buttons = coral `#e0521f` + white text (`#fc6840`
  itself fails white-text contrast); rings / selected-card glow / focus =
  `#fc6840`. Selected goal/format cards use a **light** treatment
  (`bg-[#a01789]/12 border ring`), text stays dark — sidesteps the text-colour
  conflict.
- Login (`guest.blade.php`): scoped `<style>` re-tints the shared Breeze
  `x-input-label` / `x-text-input` components (still used by the authenticated
  profile pages — don't edit those components directly).
- Sunrise (the rejected light direction) is recoverable at git `41818df`.

### Display Panel (Phase D)
`resources/js/hooks/useDisplay.jsx` — `DisplayProvider` (wraps `<App>` inside
`<BrowserRouter>`) + `useDisplay()`. Shared, persisted (`localStorage`
`aurora.display`): text size (0–4, default 2), text colour (Tailwind class),
screen brightness (50–100, a fixed black veil), font (`default` Inter / `system`
/ `poppins` / `lexend`, applied as `data-app-font` on `<html>`).
`DisplayControls.jsx` is a portal popover — `variant="nav"` (navbar) vs
`"activity"` (drill/activity header). `colors={false}` hides the text-colour swatches for
screens whose colours carry meaning — Word Categorisation, Image Vocab Match, Picture
Prompts (added 2026-09-22; this prop was documented here long before it existed, and the two
tile games had **no** Display panel at all until then). Every activity screen now has it.
- `TEXT_COLORS` (the standard 5: White / Yellow / Orange / Red / Cyan) is now the
  **single source of truth** — exported from `useDisplay`, components stopped
  redefining it. Each activity keeps its own per-layout `*_SIZES` arrays indexed
  by the shared `sizeIdx` (all expanded to 5 steps).
- The Phase I `--tf-family` CSS var is **gone** (font is `data-app-font` now);
  `--tf-size` / `--tf-color` shell scaling stays, still driven by the provider.

---

## 5. Phase 11 — Monetization (ACTIVE, not yet built in code)

**Goal:** first paying customer.

| Tier | Price | Limits |
|------|-------|--------|
| **Free** | $0 | 10 generations/month, no audio upload, no save |
| **Pro** | $12/month | Unlimited generations, all templates, audio upload, save & library |
| **School** | $49/month | Pro + up to 5 teacher accounts |

### Stripe + Laravel Cashier

```bash
composer require laravel/cashier
php artisan vendor:publish --tag="cashier-migrations"
php artisan migrate
```

`.env`: `STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`.

`config/services.php`:
```php
'stripe' => [
    'model'   => App\Models\User::class,
    'key'     => env('STRIPE_KEY'),
    'secret'  => env('STRIPE_SECRET'),
    'webhook' => ['secret' => env('STRIPE_WEBHOOK_SECRET'), 'tolerance' => 300],
],
```

- `User` model: add `use Laravel\Cashier\Billable;`.
- Webhook `POST /stripe/webhook` — must be **CSRF-exempt** in `bootstrap/app.php`.
  Events: `customer.subscription.created/updated/deleted`,
  `invoice.payment_succeeded/failed`.
- Generation counting: `generations_this_month` (int) + `generations_reset_at`
  (date) on `users`. Guard in `ActivityController::generate()`:
  ```php
  if (!$user->subscribed('default') && $user->generations_this_month >= 10) {
      return response()->json(['message' => 'Free limit reached. Upgrade to Pro.'], 403);
  }
  $user->increment('generations_this_month');
  ```
  Reset monthly via a scheduled Artisan command.
- Checkout: `$user->newSubscription('default', 'price_…')->checkout([...])`.
  Billing portal: `$user->redirectToBillingPortal(route('home'))`.

### To build
- **Upgrade modal** at the 10-generation limit.
- **Pricing page** (`/pricing`) — 3 tiers, each → Stripe Checkout.
- **Account page** (`/account`) — plan, generations used, next billing date,
  "Manage billing".
- **Navbar badge** — "Free — X/10 generations used" (hidden on Pro).

Groundwork done: beta users asked (willing at $12/mo), Stripe account + Pro/School
products created, Cashier installed + migrated locally, demo recorded, posted to
TEFL groups, `STRIPE_KEY`/`STRIPE_SECRET` on Railway. Marketing:
`docs/phase11-marketing.md`.

**Commit target:** `Phase 11: Stripe + Cashier setup, pricing page, generation limits`

---

## 5b. Aurora Business — ACTIVE (planned 2026-11-09/10; modules exist as courses, light theme next)

Small-group (3–4) Business English course **inside this app**: three 6-month modules **First Steps (A2) /
Everyday Business (B1) / Take the Lead (B1+/B2)**, 16 units × A/B/C + 4 flex days, 60 min twice a week. Own
**light, coral theme** (no glass, photos never behind text, phone-first) and a **clean student app from day one**
(homework first, no 25-drill list). Pilot = First Steps Unit 1. **Everything — decisions, unit lists, layout
tokens, plan and the "done so far" log — is in `AuroraBusiness.md`; read it first and add a dated log line when
something finishes.** Courses are listed in **two places only**: `TRILHAS` (+ `TRILHA_LEVEL`, `TRILHA_TOC`) in
`lib/trilhas.js` and `App\Support\Trilhas::NAMES` on the server — a new course goes in both.
**Personal courses (2026-12-02):** a `TRILHAS` entry with `owner: '<email>'` shows only in that login's menus
(`courseVisible`, needs `email` in `__AURORA_USER__`). First one: **SpeakoutB1** (renamed from LayraneB1 on 2026-12-03 by a
migration; Speakout B1 3rd ed., D lessons skipped, teal `tone`; Unit 1 is personalised for Layrane). `lessons:build` is
Business-only; lessons are built with `scratchpad/build_layrane_1*.php` (hand-written plan, one-to-one prompts).

---

## 6. Aurora Lessons — Phase 1 done (2026-10-04 → 06), Phase 2 next

**Direction:** the app is being reshaped as **Aurora Lessons**, with the same repo and a new name. Every lesson becomes
a **lesson pack**: Warmer → Presentation → Practice → Production, built around one core material. Aurora courses
reuse their existing activities first, and Claude only fills empty stages. Group concept doc + plan:
`https://claude.ai/code/artifact/a0c33e95-c83d-4af0-95b4-ba1008d43fa9`. **The pilot is Radiant**, which Thiago is writing
now. Lights was built by another teacher and isn't reviewed yet; from ~L04 on, its activities look one lesson
behind `TRILHA_TOC`. Phase 1 order: ✅ **1 stages in the data** (2026-10-04, `PROJECT_LOG.md` §31) → ✅ **2 "Use it!"
checklist** (2026-10-05, §32) → ✅ **3 production templates**: role-play cards, story builder, debate cards, mini
presentation (2026-10-05, §33; 3 cards per lesson by default) → ✅ **4 lesson-pack screen** (2026-10-05, §34:
`/lessons` overview + `/lessons/:trilha/:lesson`, **Lessons** in the nav; launching goes through the shared
`ActivityRenderer.jsx`, so reuse it rather than copying a type switch again) → ✅ **5 generate from the lesson's
own presentation/reading** (2026-10-06, §35: `source_activity_id` on `/api/generate`, text read server-side by
`App\Support\LessonMaterial`; the pack's "+ Add" uses it automatically) → ✅ **6 lesson mode** (2026-10-06, §36: "Teach now" on the pack → `LessonPlayer.jsx`) → ✅ **7 "Suggest one with Claude"** on an empty stage (2026-10-06, §37: `lib/fillStage.js`; saved with
`student_visible = false` until the teacher presses **Approve**, so unreviewed AI content never reaches a student).
**Phase 1 is complete.** **Units of three lessons** (2026-10-18, §39): every course unit is taught as 1A / 1B / 1C — `activities.trilha_part` (NULL = A, so old work stays put), tabs on the pack, `L01B` names, **+ From Library** always *copies* (`LibraryPicker.jsx`, `POST /api/activities/{id}/copy`). Next: real use on Radiant for a few lessons, then Phase 2 (plan-your-own home screen,
automatic core material, homework pack). `activities.stage` (`lib/stages.js` ↔ `SavedActivityController::STAGES`) is NULL until a teacher picks
one. Old activities are **not** back-filled, on purpose: picking the stage is the review.
**"Use it!"** (`UseItChecklist.jsx`): `content.targets` on speaking types (`Activity::SPEAKING_CHECK_TYPES`; new
production templates must join it). The teacher ticks targets live and picks "Who's this with?" (sessionStorage,
per tab). Ticks save as an `activity_attempts` row with **`recorded_by` set**. Every "the student's own practice"
query must use `ActivityAttempt::ownPractice()`, or a live check would count as homework done. The student sees
the list read-only ("Try to use").

### Earlier: more `/generate` formats (agreed 2026-09-20) — Homework's roadmap shipped

The Aurora Student App roadmap (S1–S5) is **complete**. **S6 (monetization)
is deferred** until real student usage exists (§4).

**Queued, in order** (mockup: the published "Generate Picker Mockup" artifact):
✅ restore the `image_vocab_match` / `word_categorisation` generators (2026-09-21) →
✅ new beginner formats: Match Pairs, Signs & Notices, Picture Prompts (2026-09-21; Picture
Prompts also covers Speak About the Photo, with level-tied openers) → **next:** exam-style
additions (TOEFL Read in Daily Life / Interview; DET Fill in the Blanks / Real-or-Fake Word /
Read Then Speak; Cambridge Gapped Text / Multiple Matching) and a fifth **Writing** goal
when the first writing prompt format lands. **Ruled out:** Interactive Reading as a
template, Portuguese translations, listening (Listen and Repeat parked).

**Decided 2026-09-22:** Practice-tab drills keep recording **no** attempts (Thiago: "no need
to record attempts now" — revisit only if he wants his partner's A2 results captured). His
"no customizing tab on Multiple Choice Cloze" report is **resolved** — he can see the Display
("Aa") panel there (`PROJECT_LOG.md` §24).
**Still open:** we never spent API calls on real generations — A1 output quality, real
Unsplash photos and 10-item True/False are unverified.

**Aurora Homework** (decided 2026-09-14, full history in
`AuroraHomework.md`): a teacher wants to hand specific content to a specific
student, decoupled from trilha entirely — both phases are done:

- ✅ **H1** (2026-09-14, commit `aa79e68`) — Cambridge/DET reachable in the
  student app. New "Practice" tab in `StudentShell`'s bottom nav
  (`PracticePage.jsx`), new routes reusing `CambridgePracticePage` /
  `DetPracticePage` directly. No new table, no scoring changes. Found and
  fixed along the way: every Cambridge/DET leaf drill component hardcoded
  its own "Back" button to `/upload`, which doesn't exist for a student —
  `resources/js/hooks/usePracticeBack.js` now lets whichever wrapper page
  renders a drill say where "back" (and the active tab) restores to.
- ✅ **H2** (2026-09-15) — assign one Library activity to one student,
  independent of trilha. **Narrowed after real use of H1**: Cambridge/DET
  didn't need an assignment mechanism (Practice's free access already
  covers it, no scarcity problem) — the actual blocker was a *custom
  generated activity* made for one specific student having no way to reach
  them at all, one-off activities being invisible to every student. So H2
  dropped the originally-planned `kind`/`practice_ref` split and shipped
  activity-only, merged with what was going to be a separate H3 (the
  student-facing list) since a permission with nowhere to see it helps no
  one. `student_assignments` table, `assertVisible()` gained a second
  visibility path, `StudentHomeworkService` (shared builder, same split as
  `StudentProgressService`). Teacher: a "Homework" section in `StudentsPage`'s
  per-student panel, kept visually separate from trilha progress. Student:
  an amber-accented "Homework — from your teacher" section in `ProgressPage`,
  kept visually separate from trilha content — same "don't blur the two"
  principle on both sides.
- **2026-09-24:** `presentation` can now reach a student through H2's assignment path (the one
  exception to `TEACHER_ONLY_TYPES`, `PROJECT_LOG.md` §29) — a teacher can leave a student a
  presentation as a take-home reference. `GrammarExplainerActivity` (the shared component) gained
  `hideSave` + a completion signal it never had (nothing rendered it to a student before); its
  mobile split-screen also had the stacked-panel scroll trap (§30, same class as True/False/MC
  Reading) — fixed the same way. The Students-page assign `<select>` now groups by folder
  (`<optgroup>`), and `php artisan activities:audit --folder=… / --name=…` (read-only) finds an
  activity across every account when it's "missing" from one login's dropdown; move it with
  `activities:export --id=<id>` + Library **Import from file** on the right account.
  **Assigning requires the activity AND the student to belong to the same login** — a trilha
  activity (normally owned by the Aurora shared login) can't be assigned directly to a
  personal-account student; export/import it in first. Real limitation, not a bug — a cross-login
  fix was offered, not requested.

Confirmed live in production 2026-09-16 — user checked the teacher-side
Homework section himself. Next step is real usage (the user's own Cambridge
B2 student), not more building — see `AuroraHomework.md` §6. Phase 11
(Monetization) is the only other thing queued, whenever that's picked back up.

---

## 7. Deployment (Railway)

- **Start command:**
  `php artisan migrate --force && php artisan queue:work --tries=3 --timeout=300 & /start-container.sh`
  — queue worker runs **in the same container** as the web server (inter-container
  filesystem isolation otherwise breaks it).
- `bootstrap/app.php` — `$middleware->trustProxies(at: '*')` for Railway's proxy.
- **`bootstrap/app.php` — `$middleware->trimStrings(except: ['content', 'content.*', 'source_text'])`.**
  Laravel's global `TrimStrings` was stripping the edge spaces cloze-family
  `parts` text carries against each gap, corrupting every saved
  cloze/open-cloze/mc-cloze/read-complete passage on save. The `content.*`
  wildcard covers nested strings. **Do not remove this.**
- Local disk is **ephemeral** — PDF text and transcripts are stored in MySQL, not
  the filesystem.
- `vite.config.js` entry is `resources/js/App.jsx` — **capital A**, Linux is
  case-sensitive.
- `guest.blade.php` loads CSS only, no `app.js` (avoids a Vite-manifest 500 on the
  login page).
- Config/route/view caches are built at image-build time; `start-container.sh`
  clears and re-caches at runtime.
- All migrations are **idempotent** (`Schema::hasColumn` guards) — safe to re-run.
  They **auto-run on every Railway deploy** via the start command.
- Records with `null` `user_id` are orphaned pre-scoping data (invisible to all
  users). All teacher controllers are scoped to `auth()->id()`; student content is
  scoped to trilha instead.
- Railway env: `APP_ENV=production`, `APP_DEBUG=false`,
  `APP_URL=https://…` (**must be `https`** — mixed-content errors otherwise),
  `SESSION_DRIVER=database`, `SESSION_LIFETIME=43200` (30 days — was unset, so it
  fell back to the 120-min default and signed teachers out mid-lesson),
  `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, `FILESYSTEM_DISK=local`,
  `ANTHROPIC_API_KEY`, `UNSPLASH_ACCESS_KEY`, `OPENAI_API_KEY`,
  `LOG_LEVEL=error`, `PORT=8080`.
- **`GENERATION_ONLY_FOR`** (optional, comma-separated emails) — when set, only those logins can call the
  Claude-spending routes (`EnsureGenerationAllowed`); everyone else gets a "paused until credits are topped up"
  message. Used 2026-09-28 → 2026-10-02 while the shared API credit ran low; **removed 2026-10-02** after the top-up
  (everyone can generate). The middleware stays as an off-switch — set the variable again to re-pause.
- **`railway run` can't reach `mysql.railway.internal`** (private network only).
  Run one-off artisan commands in prod with `railway ssh "php artisan …"` — or,
  for anything with `\` namespace separators, a `/tmp/*.php` bootstrap file over
  `railway ssh` (the shell mangles `\` in `--execute=`).
- **Session-cookie auth means an expired session looks like a broken feature.**
  `resources/js/bootstrap.js` has an axios response interceptor that redirects to
  `/login` on 401/419 (returns a never-settling promise so callers don't flash an
  error mid-nav). Without it, Laravel's raw `"Unauthenticated."` surfaces in
  whatever feature made the call. Keep it.

---

## 8. Gotchas & lessons learned

### Build / tooling
- **`scripts/generate-pronunciation-audio.mjs --force` is WHOLE-CORPUS**, not
  scoped to what you're working on — it regenerated all ~387 word files and
  silently introduced new silent clips among already-shipped audio. To fix one
  missing file, run **without** `--force`. After any bulk audio run, check
  **`git status`** (not just a byte-size scan) for the real blast radius;
  `git checkout -- public/audio/pronunciation/words/` restores tracked files.
  The `sentences/` mode is deliberately isolated from `words/` for this reason.
- **TTS silent-output failure mode:** a valid-looking but silent clip is almost
  always exactly **5,760 bytes**. Grep for that size after generating/adding audio.
- TTS is unreliable at isolating a single phoneme mid-word (rambles for 40s+) —
  that's why the 36 consonant/monophthong files use Wikimedia IPA recordings, not
  TTS. TTS is fine for whole words and short interjection-like diphthongs.
- **`npm run dev` force-killed leaves `public/hot` behind** → Laravel's `@vite`
  keeps trying `localhost:5173`, blank page / `ERR_CONNECTION_REFUSED` even after
  `npm run build`. Fix: delete `public/hot`.
- `php artisan tinker --execute` chokes on `@` in the argument on this
  Windows/PowerShell setup — use a standalone PHP bootstrap script instead.

### CSS / layout (recurring — has bitten this project 5+ times)
- **`justify-center` (or `items-center` on the scroll axis) + `overflow-y-auto`
  on the same container is a trap.** When content overflows, flexbox centres it
  and pushes the top out of reach — `scrollTop` can't go negative. This isn't
  only a "list grew too long" bug — it hits a **single fixed-height activity
  screen** just as easily once one question/answer/passage is long enough
  (`fixed inset-0` + no real page scroll makes every activity's main content
  column vulnerable). Fix: drop centring on the scroll axis, keep it on the
  cross axis, add `overflow-y-auto` + real padding. (Hit: Pronunciation select
  screens, all 3 DET select screens, then **8 activity templates at once**
  — Quiz, Word Formation, Odd One Out, Cloze, Discussion Questions, Sentence
  Transformation, Flashcards, Unjumble, Read Complete, Open Cloze — found via
  manual student-app QA, not caught by any of the automated Playwright passes
  because those never scripted "type a long answer".) A **split-screen**
  (passage-left/exercise-right) has the same failure shape when it stacks to
  one column on mobile: the outer wrapper needs `overflow-y-auto` on mobile
  (`md:overflow-hidden` to keep the desktop split unchanged) with both panels'
  flex-grow/shrink/scroll classes gated behind `md:` — otherwise the stacked
  content below the passage is unreachable no matter how the student scrolls.
  (Hit: True/False, MC Reading, then **Presentation** — 2026-09-24, `PROJECT_LOG.md` §30, only surfaced
  once a student could open one at all; the buttons at the bottom of the second stacked panel were
  unreachable. **`locator.scrollIntoViewIfNeeded()` is not a valid test for this** — it can force
  `scrollTop` through `overflow: hidden` via script, so it "passes" on broken code too; use a real
  `page.mouse.wheel()` gesture instead, and prove it by reverting the fix and rerunning.)
- **A student-facing component needs an explicit opt-out for teacher-only UI,
  not an assumption nobody will click it.** Every activity template's Save
  button/panel rendered unconditionally — `StudentActivityPlayer` never hid it,
  so a student could open the save dialog for an endpoint that 403s them. Fixed
  with an `hideSave` prop, defaulted off (teacher Library launch untouched),
  forced on from `StudentActivityPlayer`. Any *new* teacher-only control added
  to an activity template needs the same treatment from day one.
- **A card/glass treatment tuned against one background photo does NOT transfer
  to another photo.** Re-learned twice on Pronunciation. Any surface that must
  guarantee text contrast over an unpredictable photo has to be **dark and
  sufficiently opaque itself** — never a light/white translucent tint (works only
  over a backdrop you already know is dark). Re-verify with a real screenshot
  whenever a background image changes.
- **`background-attachment: fixed` breaks in Playwright `fullPage` screenshots**
  (white band below the first viewport) — screenshot artifact only, the live page
  is fine.
- Native `<select>` / `<option>` popups **don't inherit the dark theme** reliably
  across browsers — give `<option>` explicit `text-black bg-white`.
- Split-screen (passage / task) layouts need a stacked mobile rework — the ✕ ends
  up off-viewport at 390px (`TrueFalseActivity`, `McReadingActivity`).
- Audio cleanup: components that `new Audio(...).play()` must
  `useEffect(() => () => audioRef.current?.pause(), [])` or the clip keeps playing
  after unmount / navigation.

### Blade / SPA wiring
- `welcome.blade.php` injects `window.__AURORA_USER__ = @json($auroraUser)` —
  compute the `->only([...])` into a `@php` variable **first**; `@json()` can't
  parse a nested method call.
- **A leaf component's own "Back"/"Exit" button hardcoding one parent route is
  the same shape of bug as the `hideSave` one above** — it silently assumes it
  will only ever be launched from one place. All 25 Cambridge/DET drill
  components did this (`navigate('/upload', { state: { tab } })`), which broke
  the moment Aurora Homework H1 gave students a second entry point
  (`/s/practice`, not `/upload`). Fixed with a small context
  (`usePracticeBack.js`) the wrapper page sets once, instead of threading a
  prop through every leaf by hand. **Any component that navigates "back" to a
  hardcoded absolute path should be treated as teacher-only-launcher debt** —
  ask where else it might get mounted before assuming there's only one caller.

### Auth / student accounts
- **Laravel never trims password fields**, so a stray space or a NBSP/zero-width character pasted from a chat
  used to be hashed *into* a student's password → "credentials don't match" with no visible cause (`PROJECT_LOG.md`
  §25). `App\Support\Credentials` cleans email + password on create/reset, and `LoginRequest::attempt()` tries
  as-typed first, then cleaned. Anything new that sets a password should go through `Credentials::password()`.
  The Students page shows a hand-over card (exactly what was saved) and has **Reset password** per student.
  sqlite (local) compares emails case-sensitively, MySQL (Railway) doesn't — don't trust a local email-case result.
- **A signed-in user is bounced away from `/login`** (`guest` middleware), so a student's only way to switch accounts is the
  **Log out** card on the student Progress tab. Teacher data is **per account**: students are listed by `teacher_id`,
  activities by `user_id` — signing in as a different teacher (personal vs Aurora shared) shows a different set, which
  looks like "my data disappeared". To see who owns what, or why one login fails, run the read-only
  `php artisan accounts:audit [email] [--password=]` (locally, or `railway ssh "php artisan accounts:audit …"`).
  **Local vs Railway is the recurring trap** (a student created on `lesson-generator.test` doesn't exist on the live
  site): when `APP_ENV=local` every page shows a yellow **"LOCAL — not the live site"** tab (`EnvBadge.jsx`,
  `window.__AURORA_LOCAL__` from `welcome.blade.php`, and `guest.blade.php` for the login page), and the new-student
  hand-over card warns. Production audit 2026-09-22: no data lost; Gabriel's failure was this mix-up
  (confirmed by Thiago — he had been on `lesson-generator.test`; `PROJECT_LOG.md` §25).
- **Moving activities local → live:** `php artisan activities:export` (local, read-only) + Library **Import from file**
  (Railway; lands under the signed-in account, re-import is safe). The import route's `trimStrings` exception
  (`activities.*.content`, in `bootstrap/app.php`) protects cloze spacing — keep it. Students can't be moved; create them
  on Railway. An open student app re-checks `/api/me` on focus and every minute and reloads if the trilha / active flag changed.
- **Password fields the teacher fills in for someone else** (New Student, Reset password) use `PasswordField`
  (masked, eye-icon toggle, `data-1p-ignore`/`data-lpignore`/`data-bwignore`/`data-form-type="other"` — stops a
  password-manager extension claiming a field that isn't the signed-in person's own password, which was making
  typing/Backspace unreliable). The hand-over card's Login/Email/Password lines each have their own **Copy** button
  (`CopyRow`) — relying on manual text selection was the actual bug (a browser treats an email/URL as one tappable
  unit; a plain password string doesn't get that, so a tap/drag on a phone often grabbed only part of it). The real
  login page (`login.blade.php`, no app.js) has its own vanilla-JS show/hide toggle — don't add the ignore-attributes
  there, that field *is* the person's own password.
- `php artisan test` has **10 pre-existing failures** in the stock Breeze tests (`Route [dashboard] not defined`,
  closed registration, profile routes) — not regressions; `StudentLoginTest` is the one that matters for login.

### Keyboard shortcuts vs typing
- ~30 activity/drill screens register **window-level `keydown` shortcuts** (Space next/flip/reveal, F fullscreen, P/R/V,
  arrows). They used to fire while a teacher typed in a text box inside the same screen — the Save panel's Focus/name box lost
  every space (`preventDefault`) and "f" toggled fullscreen, so names came out as `Pastsimplevspresentperfect`.
  `lib/typingGuard.js` (imported **first** in `App.jsx`) stops keydown from reaching those handlers while focus is in a
  text-entry element (Escape/Tab pass through). **Don't add per-component "is typing?" checks and don't reorder that
  import** — a new shortcut is guarded automatically, but only if it listens on `window` in the bubble phase.
- **Activity names** (`lib/naming.js`, used by `SavePanel`): trilha names are `TRILHA L## · Type · Focus`; the Focus is tidied
  (spaces / underscores / invisible characters, sentence case, no `·`) and amber hints flag >6 words, Title Case,
  final/v2/copy/NEW, dates and repeated trilha/lesson/type — hints never block saving. One-off names get tidied too.
  Names saved before 2026-09-22 (many one-off ones are `Words_With_Underscores` / camelCase) are **not** rewritten
  automatically — each Library card has a **Rename** button (`PATCH /api/activities/{id}`, name only): a one-off edits the
  whole name; a trilha activity edits only its Focus and the `TRILHA L## · Type ·` prefix is rebuilt from its real
  trilha / lesson / type. The box opens pre-filled with `suggestName()` (camelCase split, underscores → spaces) for the
  teacher to check — it can't invent a space where there was no boundary ("Familyparty").
- A test that picks elements by a generic class (`div.select-none`) can start matching the yellow LOCAL badge (`role=status`) —
  scope selectors (`:not([role=status])`).

### Content strategy
- All practice-mode + trilha content is **static hand-authored JSON** — no DB, no
  runtime API. Keep batch-adding on request; don't build an authoring helper or
  wire live generation without asking. Grow in stages based on real classroom
  usage, not front-loaded huge pools.
- **Parallel subagents for content batches:** one subagent per file/type, each
  writes to its **own scratch file** (never edits the shared JSON directly —
  concurrent-edit collisions), then merge + validate **centrally** with a Node
  script (`JSON.parse`, entry counts, schema-specific checks) — don't trust each
  subagent's self-report. Restate any non-obvious validation rule (e.g. a
  homophone sentence must not contain two spellings from its own group) in every
  subagent prompt.

### Design workflow
- For any non-trivial visual/layout decision: **mock it up as a published
  Artifact first**, converge there with the teacher in plain language, then
  implement once against the real code with one screenshot pass. Iterating live
  (tweak → rebuild → screenshot → repeat) is the expensive path.

### QA data
- The `aurora@aurora.test` user's **saved library activities have malformed
  `content`** (missing `slides` / `questions`) and crash on launch **on `main`
  too** — a pre-existing data issue, not a regression. QA activity changes by
  **generating a fresh one** (mock `/api/generate`), not by launching a saved one.

---

## 9. Repo doc map

| File | What |
|---|---|
| `docs/PROJECT_LOG.md` | Full phase-by-phase history (moved out of this file) |
| `PronunciationFeature.md` | Pronunciation spec + future-topics catalog (§9–12) |
| `AuroraStudentApp.md` | Student-app roadmap (S1–S5, complete) and the mobile-first principle |
| `AuroraHomework.md` | Homework/assignment roadmap — H1+H2 complete, §6 |
| `AuroraBusiness.md` | Aurora Business course: decisions, units, light-theme tokens, plan + "done so far" log; mockup in `docs/aurora-business/` |
| `CambridgePracticeMode.md` / `CambridgeResearch.md` | Cambridge spec / research |
| `# DET Practice Mode — Feature Roadmap.md` | DET spec |
| `AuroraBranding.md` | Aurora palette / fonts / logo assets / Drive locations |
| `ProficiencyTestsComparison.md` + `*Research.md` | Market research (IELTS/TOEFL/etc.) |
| `docs/phase11-marketing.md` | Monetization marketing + revenue targets |
| `trilhas/README.md` | Trilha naming standard, ownership, status board |
