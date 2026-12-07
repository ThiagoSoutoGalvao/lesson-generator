# Lights — rebuild plan (draft)

Started 2026-12-07. Status: **plan agreed 2026-12-07** (decisions in §7). Built with `lessons:build Lights <unit> --parts=<A|B|C>`, lesson by
lesson. **Done (2026-12-07/08):** all 8 units rebuilt live (24 lessons), old work deleted unit by unit (81 activities, 24
attempts; backup `backups/lights_backup_2026-12-07.json`). Units 1–7 approved; unit 8 hidden for review. Photo
formats for 6A, 7A, 8A were added by a later `--photos-only` pass (Unsplash demo key: 50 searches an hour).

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
  (1 warmer · 3 practice · 2 production), about 8 items each, one-to-one.
- A1-friendly formats first: Match Pairs, Image Vocab Match, Flashcards, Unjumble, Quiz, Signs & Notices,
  Picture Prompts, Dialog Gap-Fill; production = Role-play with "You can say…" starters, Picture Prompts,
  Mini Presentation.
- Homework links each lesson to the next (A → B: flashcards / quiz; B → C: a short message; C → next unit's A).

**Tooling:** `lessons:build` is Business-only today (its unit plans talk about a company and a workplace). Teach it
general courses (cast instead of company, C = a real-life task instead of a workplace simulation), then
`lessons:build Lights 1 8` writes each unit plan into the 📝 brief and builds the lessons. The same command then
rebuilds **Glow and Radiant** later.

## 4. Texts: a different text type every lesson (no fixed cast)

Decided 2026-12-07: **no storyline or recurring cast.** Each reading uses the text type that fits its language
(a chat, a contact list, a magazine profile, an email, a flat ad, a notice, a blog post) with its own people.
Reading layouts that help A1: email cards and the magazine layout exist; **chat thread**, **profile / form cards**
and **ad / noticeboard** are proposed (mockup first).

## 5. Units → lessons

| Unit | A — input | B — practice | C — real-life task |
|---|---|---|---|
| **1** Hello! | I / you + *to be* (I'm, you're, are you?), my / your, the alphabet (spell your name) · Reading: a new student's first message in a class group chat | Numbers + age, countries and nationalities · Reading: welcome cards on a language-school noticeboard | Favourite things + class expressions · **Task:** meet someone new at a party (name, spell it, age, country, favourites) |
| **2** People | he / she / it + *is* (all forms), jobs · Reading: magazine "Meet the team" profiles of a small café | his / her / its, email address, phone number · Reading: a club secretary's email introducing new members | "How are you?" + feelings · **Task:** join a gym — give your details at reception, chat with a member |
| **3** Right now | Everyday verbs (eat, work, live, study, watch, read, wear) + present continuous I / you · Reading: "What are you doing?" chat thread | Present continuous he / she / they, questions · Reading: photos from a party | Clothes and accessories (+ state verbs if they come up) · **Task:** describe people in photos: who, what they're wearing, what they're doing |
| **4** My week | Routine verbs, days, time · Reading: a nurse's week of night shifts (blog) | Present simple I / you / we / they (no 3rd person), frequency · Reading: "What do you have for breakfast?" | Food and drinks · **Task:** at the café — order, and agree a day and time to meet |
| **5** Family and friends | Present simple 3rd person (works, doesn't, does she?) · Reading: magazine "A day in the life of a farmer" | Object pronouns (me, him, her, us, them) · Reading: an email about my family | Personality adjectives · **Task:** describe a friend or family member |
| **6** I can do it! | *can* (all forms) + new verbs · Reading: a talent-show poster + entries | Adverbs of manner (well, fast, slowly, carefully) · Reading: a dog-training class report | Rules (can / can't) · **Task:** read the gym rules (signs), then explain them to a new member |
| **7** Home and town | *There is / there are* + parts of a house · Reading: an apartment ad | Places in a city + prepositions of place · Reading: "Our neighbourhood" guide | Present continuous + places (my son is playing football at school) · **Task:** "Where is everyone?" — describe a busy Saturday in town |
| **8** Plans | Future time expressions + *going to* · Reading: weekend plans in a group chat | *will* (offers, promises, quick decisions) · Reading: emails planning a birthday party | Free time and holidays · **Task:** plan a party together |

The detailed unit plans the builder follows are `docs/lights/units/lights-01.md` … `-08.md`.

## 6. Cost and order

24 lessons × (reading + presentation + 6 activities) = 192 items. Business units cost about $0.50 each with the
current model, so **about $4–6 for all of Lights**; photo formats are limited by the Unsplash demo key (50
searches an hour), so they run in a later photo pass.

Order: (1) teach `lessons:build` general courses → (2) back up → (3) Unit 1: delete old, build, Thiago reviews →
(4) units 2–8 in one run → (5) set the students' "Taught up to".

## 7. Decided (2026-12-07)

1. **Old work goes unit by unit**, after one full backup: each old unit is deleted just before its new version is
   built.
2. **One-to-one** (teacher + student roles, about 8 items per activity), like Radiant and Speakout B1.
3. **No fixed cast**: a different text type and people each lesson (changed later the same day).
4. **Lights stays general English.** A Business Starter for business beginners is a separate idea for later.
