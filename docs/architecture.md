# Architecture

B2B Content OS is a static single-page app. There is no backend.

```text
data/  ──►  engine/  ──►  state/  ──►  pages/ + components/
topics      pure logic    workspace    React
```

| Folder | Rule |
| --- | --- |
| `src/engine` | Pure, deterministic functions. No React, no browser storage |
| `src/data` | Content: industries, topics, defaults, demo company |
| `src/state` | One `Workspace` object, held in React context, validated and saved to local storage |
| `src/components` | Reusable interface parts without page knowledge |
| `src/pages` | One screen per file. They connect state, engine and components |

## The workspace

Everything a user creates is one JSON-serialisable object, defined in `src/engine/types.ts`:

```ts
interface Workspace {
  version: 1;
  demo?: boolean;
  profile: CompanyProfile;
  voice: BrandVoice;
  strategy: Strategy;
  customTopics: Topic[];
  items: ContentItem[];
}
```

A `ContentItem` is a post or a thread. There is no separate calendar entry: an item with a `date` appears in the calendar, and an item without one is a library draft.

`generated: true` marks an item made by the planner and not changed since. `mergeCalendar` may replace only those. Any edit removes the flag.

## From profile to calendar

1. `generateStrategy(profile, topics, seed)` averages the weights of the chosen goals, adds the positioning weights, keeps the top five pillar kinds and rounds the shares to 100%.
2. `generateCalendar(options)` handles each platform separately:
   - `postingDays` spreads the weekly number over the available days.
   - A smooth weighted round-robin picks the pillar, which keeps shares accurate and avoids runs of the same pillar.
   - The least-used template of that pillar wins. Ties go to the funnel stage that is furthest behind its target.
   - The least-used topic wins, avoiding yesterday's topic and pairs that were already used.
3. `compose` joins opening, body and ending, and `applyVoice` applies the voice rules.

Randomness comes from a seeded generator, so results are reproducible.

## Dates

Days are `YYYY-MM-DD` strings and all arithmetic is in UTC (`src/engine/dates.ts`). Only `todayISO` reads the local clock. This avoids posts jumping a day because of time zones or clock changes.

## Storage and safety

`parseWorkspace` checks every field of stored data and backup files before use. If stored data cannot be read, the raw text is copied to `b2b-content-os:workspace:unreadable` before the demo loads, so work is not lost silently. If the browser refuses to save, the app shows a warning.

User text is always rendered as text, never as HTML. CSV cells that could run as spreadsheet formulas are escaped.

## Changing the data format

People keep years of work in this format, so:

- **Adding an optional field** is safe. Add a `maybe(...)` guard in `src/state/workspace.ts`.
- **Anything else** needs a new `version` and a migration from the previous one inside `parseWorkspace`, with a test that opens an old file.
- **Do not rename or remove template ids.** Saved posts refer to them.

## Interface

- Colours are CSS variables in `src/index.css`, mapped to Tailwind tokens such as `bg-surface` and `text-muted`.
- The six pillar colours were checked for colour-vision deficiency and always appear with a text label.
- Routes use the URL hash, and assets use relative paths. The build works on any static host and in any subfolder.

## Tests

`npm test` covers the engine (every template with every topic in three voices), storage validation, and the main user journeys through the interface.
