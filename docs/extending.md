# Adding templates, topics and industries

All content lives in two files: `src/data/industries.ts` and `src/engine/templates.ts`.

## Add an industry

Add an object to the `industries` array:

```ts
{
  id: 'legal',
  label: 'Legal services',
  defaults: { offer: 'contract review services', role: 'in-house counsel', company: 'companies without a large legal team' },
  topics: topics('legal', [
    ['contracts', 'Contract review', 'contract review',
      'contracts wait two weeks for a signature',                     // problem
      'deals slip into the next quarter over a clause nobody reads',   // cost
      'every contract needs a full review',                            // myth
      'most contracts need three clauses checked and nothing else',    // truth
      ['List the contract types you sign most', 'Agree on your standard terms', 'Mark the clauses that always need a lawyer', 'Give sales a fallback for each clause', 'Review the exceptions monthly'],
      'days from draft to signature',                                  // metric
      'it shows where the waiting happens',                            // metricWhy
      'Which clause delays your contracts most often?'],               // question
    // four more topics
  ]),
}
```

Five topics are enough for a varied month.

### Grammar rules

Templates insert these fields into sentences, so their form matters. The tests check most of it.

| Field | Form | Used like this |
| --- | --- | --- |
| `phrase` | Noun phrase | “If you track one number for **contract review**…” |
| `problem` | Clause | “It is for you if **contracts wait two weeks for a signature**.” |
| `cost` | Clause | “Then **deals slip into the next quarter**.” |
| `myth` | Clause, and a common belief | “People assume that **every contract needs a full review**.” |
| `truth` | Clause, and something you can defend | “In practice, **most contracts need three clauses checked**.” |
| `steps` | Five commands, capital letter, no full stop | “1. **List the contract types you sign most**” |
| `metric` | Noun phrase | “The number to watch is **days from draft to signature**…” |
| `metricWhy` | Clause | “…because **it shows where the waiting happens**.” |
| `question` | Full question | Used as an ending |

Clauses start with a lowercase letter and have no full stop. Keep each one under about 100 characters, so it fits in a post on X.

## Add a template

Add an object to the `linkedin` or `x` array:

```ts
{
  id: 'li-question-list', // permanent: saved posts refer to it
  platform: 'linkedin',
  format: 'post',         // or 'thread' on X, where each body entry is one post
  name: 'Questions to ask your team',
  category: 'Educational',
  kind: 'education',      // the pillar it serves
  stage: 'awareness',
  bestFor: 'Team leads',
  structure: ['Opening', 'Questions', 'Call to action'],
  hookId: 'question',
  ctaId: 'share',
  title: (t) => `Questions about ${t.phrase}`,
  body: ({ topic, profile, voice }) => [
    `Three things to ask your team about ${topic.phrase}:`,
    // …
  ],
}
```

- Leave the opening and the ending out of `body`. They are added for you.
- Use `pronouns(voice)` instead of writing “we” or “our”.
- Use `[square brackets]` for anything only the author can know.

The studio, the calendar and the tests pick up the template on their own.

## Add an opening or an ending

Add to `hooks` or `ctas` in the same file. Keep openings under 140 characters where you can, because that is what people see first.

## Check your work

```bash
npm test
npm run examples
```

Then read the new text in `examples/`. Tests find broken grammar rules. Only a person can find a dull sentence.
