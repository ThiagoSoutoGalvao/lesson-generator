# Radiant: redo plan (no storyline, topic-led)

Started 2026-12-15. **Why:** Lessons 6–11 were planned as one continuing story (the shared flat: Bia, Theo and Clara),
so every lesson kept coming back to flatmates. **New rule for all three trilhas (Lights, Glow, Radiant):** no
recurring characters. Every lesson gets its own interesting topic about real **people, places or historical events**,
and the topic is chosen because it naturally needs that lesson's grammar. Pitch the topic to the level.

Units 1–5 are already topic-based (forum "never done that", working in Japan, overtourism, digital detox...),
so they stay as they are for now. Units 6–11 are redone. Topics for 9–11 are a first draft (he didn't like the first set; agree each unit before building). Each unit is still A input · B practice · C a real task.

| Unit | Grammar | A | B | C |
|---|---|---|---|---|
| 6 | Narrative tenses + adverbs of manner | Apollo 13: "Houston, we've had a problem" | The Chilean miners' rescue (2010) | The Mary Celeste: tell the mystery your way |
| 7 | Confused verbs + verbs + prepositions | Discoveries made by mistake (penicillin, the microwave, Post-its) | Shackleton's Endurance expedition | Pitch an invention |
| 8 | Reported speech | **Famous misquotes** ("They never said that"): statements | **The Beatles' first US press conference (1964)**: questions | **Agatha Christie's disappearance (1926)**: reporting verbs, detective interview |
| 9 | Indefinite pronouns + relative clauses | Unsolved mysteries (D.B. Cooper, the Voynich manuscript) | People who changed a city (relative clauses) | "Who am I?": describe a famous person or place |
| 10 | Phrasal verbs | The Great Fire of London (broke out, burnt down, put out) | Climbing Everest: Hillary and Tenzing (three-part verbs) | Plan a trip to a famous place |
| 11 | Minimal pairs | Misheard song lyrics (mondegreens) | Why English spelling is so strange (printing press, the Great Vowel Shift) | A spelling bee / phone-spelling task |
| 12 | Project | The student researches and presents a person, place or event of their choice | | |

Built with `lessons:build Radiant <unit> --parts=…` from `docs/radiant/units/radiant-NN.md` (the topics live there), live and approved; Thiago adjusts with the edit buttons.

## Done so far
- 2026-12-15: plan drafted. Unit 8 topics agreed (misquotes / Beatles 1964 / Agatha Christie); `radiant-08.md` written; building 8A first.
- 2026-12-15: old 8A deleted (7 acts, 2 attempts; backup `backups/radiant_8A_backup_2026-12-15.json`). **New 8A built live and approved** (ids 2160–2167): reading "They Never Said That" + presentation + Vocabulary-led grid (automatic: Reading-led overlapped 7C). Flashcards remade (2165) because the grid's flashcard slot said "about work" (fixed in `lessonGrids.json`, 678371f). `lessons:build --grid=` added (751e6c7) to pick a grid by hand. Helpers: `scratchpad/qa_2026-09/course_part.php list|delete|approve <Trilha> <unit> <part>`, `remake_activity.php <id> <reading id> <prompt file>`. On Railway start builds with `setsid nohup … < /dev/null &` (a plain nohup died with the SSH session). Next: 8B, 8C.
- 2026-12-15: old 8B/8C deleted (14 acts, 0 attempts; backup `backups/radiant_8BC_backup_2026-12-15.json`). **8B (Beatles 1964, Grammar-led) and 8C (Agatha Christie, Simulation) built live and approved** (ids 2168–2181). Readings fact-checked; one wrong line in 8C fixed with `scratchpad/qa_2026-09/fix_text.php`. **Unit 8 done.** Next: agree Unit 9 topics.
