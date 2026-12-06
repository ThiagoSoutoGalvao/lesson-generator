# Lights — rebuild plan (draft)

Started 2026-12-07. Status: **draft for Thiago to decide on.** Nothing is built or deleted yet.

## 1. Why and what

Lights (8 units, real beginners, A1) was built quickly by another teacher and never reviewed: from ~L04 its
activities sit one lesson behind the syllabus, and only 1A–8A exist for most units. We rebuild it the way the Aurora
Business courses were built: **every unit = 1A / 1B / 1C**, each lesson with its own reading + presentation and a
grid of activities, saved hidden until approved.

The syllabus stays the ToC PDF (`TRILHA_TOC.Lights` in `lib/trilhas.js`). This plan only splits each unit into
three lessons and gives the course one storyline.

## 2. What's live now (2026-12-07)

- **81 activities**, all on the Aurora shared login: L1A 8 · L2A 8 · L3A 6 · L4A 6 · L4B 5 · L4C 8 · L5A 9 ·
  L6A 11 · L6B 8 · L6C 1 · L7A 5 · L8A 6. 8 lesson briefs (📝).
- **5 active students** (all Thiago's): Renata, Rafael, Ketlin, Jéssica, and a test "Thiago". **24 attempts**
  recorded on the old activities. No "Taught up to" mark set (they see 1A only).

**Removing the old work:** first `activities:export` all 81 to `backups/lights_backup_2026-12-07.json` (plus the
24 attempts and the 8 briefs), then delete. Deleting removes those 24 attempts from the students' Progress: it's
history only, they lose no access. Do it **unit by unit, just before that unit is rebuilt**, so students always
have something to open.

## 3. Method (same as Aurora Business)

- **A = input** (the new language in a reading + presentation), **B = practice** (more of the same, a new text),
  **C = a real-life task** (a short role-play / simulation that uses everything from A and B).
- Per lesson: **reading** (A1: 2–4 short paragraphs, mostly 3–8-word sentences, present simple / "to be" / "can")
  + **presentation** (5–6 slides, examples from the reading, a "common mistakes" slide) + **6 activities**
  (1 warmer · 3 practice · 2 production), about 8–10 items each.
- A1-friendly formats first: Match Pairs, Image Vocab Match, Flashcards, Unjumble, Quiz, Signs & Notices,
  Picture Prompts, Dialog Gap-Fill; production = Role-play with "You can say…" starters, Picture Prompts,
  Mini Presentation.
- Homework links each lesson to the next (A → B: flashcards / quiz; B → C: a short message; C → next unit's A).

**Tooling:** `lessons:build` is Business-only today (its unit plans talk about a company and a workplace). Teach it
general courses (cast instead of company, C = a real-life task instead of a workplace simulation), then
`lessons:build Lights 1 8` writes each unit plan into the 📝 brief and builds the lessons. The same command then
rebuilds **Glow and Radiant** later.

## 4. Storyline: Sunny Street

One apartment building, a few neighbours, met in Unit 1 and followed through the course (it reaches Unit 7's
house and neighbourhood naturally). Suggested cast: **Ana** (new in the building, starts English classes),
**Mr and Mrs Park** (retired, 60s), **Leo** (student, 20), **Sofia** (nurse, works nights), **Max** (the dog).
Names are international, no nationality stereotypes.

## 5. Units → lessons

| Unit | A — input | B — practice | C — real-life task |
|---|---|---|---|
| **1** Hello! | I / you + *to be* (I'm, you're, are you?), my / your, the alphabet (spell your name) · Reading: Ana's first message in the building chat | Numbers + age, countries and nationalities · Reading: welcome cards on the noticeboard | Favourite things + class expressions · **Task:** meet a neighbour in the lift (name, spell it, age, country, favourites) |
| **2** People | he / she / it + *is* (all forms), jobs · Reading: "Who's who on Sunny Street" | his / her / its, email address, phone number · Reading: the building contact list | "How are you?" + feelings · **Task:** fill in a gym sign-up form, then chat at the door |
| **3** Right now | Everyday verbs (eat, work, live, study, watch, read, wear) + present continuous I / you · Reading: "What are you doing?" chat thread | Present continuous he / she / they, questions · Reading: photos from a party | Clothes and accessories (+ state verbs if they come up) · **Task:** describe people in photos: who, what they're wearing, what they're doing |
| **4** My week | Routine verbs, days, time · Reading: Sofia's week of night shifts | Present simple I / you / we / they (no 3rd person), frequency · Reading: "What do you have for breakfast?" | Food and drinks · **Task:** at the café — order, and agree a day and time to meet |
| **5** Family and friends | Present simple 3rd person (works, doesn't, does she?) · Reading: a day in the life of Mrs Park | Object pronouns (me, him, her, us, them) · Reading: Leo's message about his family | Personality adjectives · **Task:** describe a friend or family member |
| **6** I can do it! | *can* (all forms) + new verbs · Reading: the building's talent show | Adverbs of manner (well, fast, slowly, carefully) · Reading: Max's dog-training report | Rules (can / can't) · **Task:** read the building and gym rules (signs), then explain them to a new neighbour |
| **7** Home and town | *There is / there are* + parts of a house · Reading: an apartment ad | Places in a city + prepositions of place · Reading: "Our neighbourhood" guide | Present continuous + places (my son is playing football at school) · **Task:** "Where is everyone?" — describe a busy Saturday on Sunny Street |
| **8** Plans | Future time expressions + *going to* · Reading: weekend plans in the chat | *will* (offers, promises, quick decisions) · Reading: planning the street party | Free time and holidays · **Task:** plan the street party together |

## 6. Cost and order

24 lessons × (reading + presentation + 6 activities) = 192 items. Business units cost about $0.50 each with the
current model, so **about $4–6 for all of Lights**; photo formats are limited by the Unsplash demo key (50
searches an hour), so they run in a later photo pass.

Order: (1) teach `lessons:build` general courses → (2) back up → (3) Unit 1: delete old, build, Thiago reviews →
(4) units 2–8 in one run → (5) set the students' "Taught up to".

## 7. Decisions for Thiago

1. Delete the old Lights work (with the backup and the 24 attempts lost from Progress)? Unit by unit, or all at once?
2. Groups or one-to-one? (Changes the role-plays and how many items each activity has.)
3. The Sunny Street storyline and cast — keep, or another idea?
4. Is Lights still general English, or does it also become the beginner step before First Steps (the "Business
   Starter" idea in `docs/aurora-business/beginner-prep-plan.md`)?
