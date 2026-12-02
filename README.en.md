# Shadowrun 5 · Character Builder

[Português](README.md) · **English**

A character builder for Shadowrun 5th Edition with no backend, available in Brazilian Portuguese and English. The character is a JSON file that can be exported and imported, and the draft is saved in the browser.

Live site: https://jardelbrando.github.io/shadowrun-character-builder/

## Running locally

Requires Node.js LTS.

```bash
npm install
npm run dev
```

Other commands:

```bash
npm test
npm run build
```

The build outputs a static site to `dist/`, which can be hosted on any static file host.

## Deployment

Every `git push` to the `master` branch triggers `.github/workflows/deploy.yml`. GitHub installs the dependencies, runs the tests and the build, and publishes `dist/` to GitHub Pages. If a test fails, the site stays on the previous version. Progress shows up in the repository's **Actions** tab.

## How to use

- **Steps:** the nine steps follow the book's order, and you can jump between them.
- **Requirements:** each step starts with a list of what must be done to move on. An unmet requirement shows its error message right below it, but navigation is never blocked.
- **Explanations:** underlined terms open an explanation card on hover.
- **Catalog:** in Step 6, gear and augmentations come from the book, with descriptions, Rating, grade and modifications.
- **Language:** the **PT** and **EN** buttons at the top switch the interface, rules, glossary and catalog. The choice is saved in the browser; on the first visit, the browser's language is used.
- **Static:** the old-screen effect is off by default. The **Static** button at the top turns it on and off, and the choice is saved in the browser.
- **Sheet:** **View sheet** builds the final character sheet, which can also be printed.

## Stack

React, TypeScript and Vite · Zustand (state) · Zod (JSON validation) · Motion (animations) · Tailwind CSS (theme) · Radix UI (selects, dialogs and explanation cards) · Vitest (tests).

## Structure

| Folder | Contents |
|---|---|
| `src/data/` | The book's rules as JSON: priorities, metatypes, skills, qualities, spells, complex forms, powers, programs, traditions and lifestyles |
| `src/data/catalog.json` | 454 items from the book: weapons, accessories, armor, electronics, tools, vehicles, cyberware and bioware. Loaded only when the Resources step opens |
| `src/data/glossary.json` | Text for the explanation cards |
| `src/data/en/` | English translation: book names (`names.json`), glossary, catalog and megacorps, using the English edition's terms |
| `src/i18n/` | Current language (`lang.ts`, with the `L(pt, en)` helper), book data switching (`data.ts`) and catalog names and codes (`catalog.ts`) |
| `src/schema/` | Character format and import/export |
| `src/engine/derive.ts` | Calculations: points, Karma, nuyen, Essence, limits, Initiative and condition monitors |
| `src/engine/validate.ts` | Creation rules. Each issue names the step and the requirement it belongs to |
| `src/engine/requirements.ts` | Requirement list for each step, shown at the top |
| `src/engine/catalog.ts` | Builds the chosen item: Rating, grade, Capacity and modifications |
| `src/engine/megacorp.ts` | Picks the megacorp for each step and the one watching the character, with data in `src/data/megacorps.json` |
| `src/engine/book-examples.test.ts` | Tests with the book's examples (Jefferson, Beto and Clara), the catalog and the requirements |
| `src/i18n/i18n.test.ts` | Translation coverage and language switching tests |
| `src/steps/` | The book's nine steps |
| `src/sheet/` | Final sheet, also used for printing |
| `src/ui/` | Visual components, explanation cards and effects |

The exported JSON stores only the player's choices. Derived values are always recalculated, so they never go out of sync with the data. When changing the format, bump `SCHEMA_VERSION` in `src/schema/character.ts` and handle the migration in `src/schema/io.ts`.

The saved character stays in Portuguese (ids, spirit types, quality options and catalog items); only the screen changes language. That way a JSON exported in one language opens the same in the other. Catalog items show their translated name; custom items keep the name that was typed. For new interface text, use `L('português', 'English')`; for new book data, add the translation in `src/data/en/`. A test fails if a skill, spell, quality, glossary entry or catalog item is missing its translation.

To add a new rule, add the issue in `validate.ts` with a `rule` and register that requirement in `requirements.ts`. A test fails if an issue has no requirement in its own step.

## Where the PDF contradicts itself

The project follows the Brazilian Portuguese edition of the book, whose text has some inconsistencies. These were the decisions made:

| Topic | What the PDF says | Decision |
|---|---|---|
| Mystic adept Power Points | 5 Karma in the text and example; 2 Karma in the checklist | 5 Karma |
| Damage of Knockout, Stunbolt and Stunball | `Damage: P`, despite the name | Kept as in the PDF. Likely a translation error; check at the table |
| Jefferson's VR Initiative | The example shows 10; the formula (Data Processing + Intuition) gives 8 | The table's formula |
| Voice Control | 0.5 PP per level in the list; 0.25 in the example, under a different name | 0.5 PP per level |
| Extra cost for dwarfs and trolls | The table mentions Lifestyle; Beto's example and the checklist also mention gear | Lifestyle only |
| Sprites | The example mentions a sprite type that isn't in the list | Uses the five types from the list |
| Beto's Karma in the example | 15 in one passage, 16 in another | No effect on the calculation |
| Forbidden items | The tables use both F and P | Treated as P (Forbidden; shown as F in English) |
| Autopicker cost | The table row is cut off | 500¥ per Rating, as in Clara's example |

Own interpretation, since the book isn't explicit: for the Street and Prime levels, "maximum of 26/70 Karma" became a limit of 13/35 for positive qualities and for negative ones, like the 25 of the standard level.

Check the book: the summaries for **Toughness** and **Scorched** point to the original description, and **Home Ground** has a generic "Other bonus from the book" option, because that passage didn't come out readable in the text extraction.

## Not included yet

- A catalog of rituals and preparations: today they are free-text fields, with cost and limit applied.
- Breaking up skill groups in Step 7.
- Advancement after creation, and initiation/submersion.
- Situational gear effects: items describe the effect, but only permanent bonuses enter the calculations.
- Cyberlimb customization: the table for Strength and Agility above 3 isn't in the catalog yet.

## Copyright

Shadowrun is a trademark of its respective owners. This project stores names and game-mechanic values for personal use. Summaries and descriptions are original text. Before publishing, check the rights holder's fan policy.
