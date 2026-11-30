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
- **Part 1, grammar and vocabulary:** four groups of about 10 questions (A1, A2, B1, B2), all in work
  situations. Each group must be passed (about 6 of 10) to reach the next one, so it stops when the
  questions get too hard. A beginner is done in a few minutes.
- **Part 2, reading:** a short work email and 3 questions (skipped for beginners).
- **Part 3, writing:** a short email (50–80 words), handed in for a teacher to read, using the same box as the
  Cambridge writing exam mode. **No AI correction** (Aurora rule).
- **Part 4, a 10-minute video chat** with a teacher, with a 4-point checklist on the teacher's page.
- **Teacher page "Placement":** the share link, the list of results, the scores per part, the email, the
  checklist and notes, then **Confirm course** and **Create student account**.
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
5. **Placement test questions** (mockup): show the level to the person? What do we ask at the start?
   Is the speaking chat always needed? Who sees results?

## 5. Order of work (Business first)

1. Agree the placement test mockup → build it (questions written once, no running cost).
2. Decide the beginner course → plan the units with `/plan-business-unit` → build with `lessons:build`.
3. Later, not now: review Lights, Glow and Radiant.
