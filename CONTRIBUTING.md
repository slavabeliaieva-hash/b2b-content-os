# Contributing to B2B Content OS

Thank you for helping. Contributions of any size are welcome, and many need little or no code.

## Ways to help

| You are… | Good first contribution |
| --- | --- |
| A marketer or copywriter | Improve a topic, an opening or a template |
| Working in an industry we do not cover | Add an [industry pack](docs/extending.md#add-an-industry) |
| A developer | Pick something from the [roadmap](docs/roadmap.md) or an open issue |
| A user | Report a bug or describe where you got stuck |

For anything larger than a small fix, please open an issue first, so nobody does work that cannot be merged.

## Set up

1. Fork the repository and clone your fork.
2. Use Node.js 22.12 or newer (`nvm use` reads `.nvmrc`).
3. Run `npm install`, then `npm run dev`.
4. Create a branch: `git switch -c short-description`.

Before you open a pull request:

```bash
npm run check
```

This runs the same lint, type, test and build steps as CI. If you changed templates, topics or demo data, also run `npm run examples` and commit the result.

## Guidelines for code

- Keep content logic in `src/engine` as pure functions. The engine must not import React.
- Add a test for each behaviour you add or fix.
- Every control needs a label and must work with a keyboard. Never use colour alone to carry meaning.
- Use the colour tokens in `src/index.css`, so both themes keep working.
- Discuss new dependencies in an issue first. There are very few, on purpose.
- Changing the shape of the workspace affects people's saved data. Read [Changing the data format](docs/architecture.md#changing-the-data-format).

## Guidelines for content

- **Do not invent facts.** No made-up statistics or results. Use a `[placeholder]` for anything only the author can know.
- Write plainly. Avoid hype and engagement bait.
- Follow the [grammar rules for topics](docs/extending.md#grammar-rules). Tests check them.
- Do not copy other people's posts or templates.

## Pull requests

Keep each one to a single subject. Explain what changed and why, and add before and after screenshots for visual changes. A maintainer will review it, and may suggest edits.

By contributing you agree that your work is released under the [MIT License](LICENSE) and that you will follow the [Code of Conduct](CODE_OF_CONDUCT.md).
