# Aurora Business — Placement test and a beginner course (plan, draft)

Started 2026-11-30. Status: **draft for Thiago and the partners to decide on.** Nothing is built yet.
Placement test mockup: https://claude.ai/artifact/KmuZJraoXNeKWR87qv8eZz

## 1. The problem

First Steps starts at **A2**. A real beginner can't follow it from Unit 1, and we have no way to tell
who is a beginner before they join a group. We need two things:

1. A **placement test** that sends each person to the right module, and catches real beginners.
2. A **beginner course** to sell to those people as the step before First Steps.

```
Placement test ─┬─ beginner / A1 → Business Starter (new, ~3 months) ─┐
                ├─ A2            → First Steps        (6 months) ←────┘
                ├─ B1            → Everyday Business  (6 months)
                └─ B2            → Take the Lead      (6 months)
```

## 2. Placement test (see the mockup)

- **A public page in the app** (`/placement`), with no login. It's the Aurora app, so the test also shows
  people what the course looks like. Better than a Google Form: scored instantly, results land in the app,
  and the teacher can turn a result into a student account in one click.
**Structure (agreed 2026-11-30).** The online part covers grammar, vocabulary, "what do you say?" and reading.
Listening and speaking happen in the video chat.

| Each level: A1, A2, B1, B2 | Questions |
|---|---|
| Grammar | 6 |
| Work vocabulary | 4 |
| What do you say? (short work situations) | 3 |
| Reading: one short text at that level (A1 chat message · A2 email · B1 notice · B2 short report) | 3 |
| **Total** | **16**, about 7–8 minutes |

- **11 of 16 (about 70%)** opens the next level; below that, the questions stop and the writing starts.
  A real beginner stops after A1 (about 8 minutes) and skips the writing. A B2 person answers all 64 (about 35 minutes).
- Every question has **"I don't know"**, so people don't guess.
- **Writing**, sized to the highest level passed: A1 a 2–3 sentence message · A2/B1 a 50–80 word email ·
  B2 a 100–120 word email with a request or an opinion. Typed in the same box as the Cambridge writing
  exam mode, read only by the teacher. **No AI correction** (Aurora rule).
- **The person never sees a level.** The last page says "Thanks, we'll be in touch soon".
- **The video chat is always part of it** (about 15 minutes): speaking and listening, plus the teacher
  presents the course and answers questions. A 4-point checklist and notes on the teacher's page.
- **Teacher page "Placement":** the share link and the list of results. Each result shows, per level,
  grammar · vocabulary · situations · reading, a **"check in the chat"** flag on a borderline level
  (9–10 of 16), and the email. Then **Confirm course** and **Create student account**. The teacher
  always makes the final call.
- **Content:** 64 questions, 4 texts, 4 writing tasks. Claude drafts them in a Claude Code session (no API credit),
  Thiago reviews. Draft: `docs/aurora-business/placement-questions.md`. Later: a second version per level
  so answers can't be passed around.
- **Costs nothing to run:** questions are written once and stored with the app, like the Cambridge practice.
- Original questions only (no Cambridge or other exam material), and the result never claims to be an exam score.

## 3. The beginner course: two options

| | A. Rework Lights | B. New "Business Starter" (recommended) |
|---|---|---|
| What | Review Lights, fix it, give it the Business look | A new A1 module built like First Steps |
| Contexts | Daily life (house, free time, food) | The office: colleagues, workday, simple messages |
| Format | One-to-one lessons, no A/B/C plan | Units of three lessons (A input · B practice · C simulation), for groups |
| Quality | Built by another teacher, never reviewed; from L04 its activities look one lesson behind its own syllabus | Built with `lessons:build` from a plan we write |
| Cost | Teacher time | About US$0.50 of Claude credit per unit, roughly **$4–5** in total |
| Effect on Lights | Changes it | Lights stays as it is for the general courses |

**Recommendation: B.** It keeps the selling story clear ("the course that gets you ready for First Steps"),
it is built for groups, and it leaves Lights alone. **Use the Lights grammar order** so that the two courses
match and teachers who know Lights can teach Starter.

### Proposed units (8 units × A/B/C = 24 classes + 2 review days ≈ 3 months, twice a week)

| Unit | Title | Grammar (as in Lights) | Work context |
|---|---|---|---|
| 1 | Nice to meet you | to be (I, you), my / your, alphabet, numbers | Names, spelling a name and an email, saying hello |
| 2 | People at work | to be (he, she, it), his / her, jobs | Colleagues, jobs, phone numbers, "How are you?" |
| 3 | Busy right now | present continuous, everyday verbs | What people are doing in the office now; a short status message |
| 4 | My working day | present simple (I, you, we), time, days, frequency | Work routine, opening hours, lunch |
| — | *Review day 1* | | |
| 5 | My colleagues | present simple (he, she), object pronouns, personality adjectives | Describing a colleague and what they do |
| 6 | Can you help me? | can (all forms) | Skills, simple requests, office rules |
| 7 | Where is it? | there is / there are, prepositions of place | The office and the area around it |
| 8 | Next week | going to, will | Plans, a simple calendar, the next step at work |
| — | *Final day* | | |

The writing thread gets lighter at A1: the last homework of each unit is a message of 2–3 sentences.

Overlap: First Steps Units 1–4 cover similar topics at A2. That's fine as revision for Starter graduates.

## 4. To decide

1. **Option A or B** for the beginner course (recommended: B).
2. **Name and length:** "Business Starter", 8 units, about 3 months?
3. **How to sell it:** on its own, or as a package with First Steps ("9 months from zero")?
4. **Enough beginners for a group?** If not, Starter could run one-to-one or in pairs at another price.
5. **Placement test:** what do we ask at the start (name, WhatsApp or email, job)?
   Decided: no level shown to the person; the video chat is always part of it (2026-11-30). **Public link, no
   login**; the person gets an account only after the chat, from the result. Results go to a **Placement** tab on
   the **Aurora shared login** (2026-12-01). Guard against junk: one test per WhatsApp/email + a hidden anti-bot field.

## 5. Order of work (Business first)

1. Agree the placement test mockup → build it (questions written once, no running cost).
2. Decide the beginner course → plan the units with `/plan-business-unit` → build with `lessons:build`.
3. Later, not now: review Lights, Glow and Radiant.
