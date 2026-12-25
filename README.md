# B2B Content OS

**Plan, write and optimize B2B content for LinkedIn and X. Open source, runs in your browser, no API keys.**

[![CI](https://github.com/slavabeliaieva-hash/b2b-content-os/actions/workflows/ci.yml/badge.svg)](https://github.com/slavabeliaieva-hash/b2b-content-os/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-14523f.svg)](LICENSE)

![Overview with a two-week run sheet, upcoming posts and pillar balance](docs/screenshots/overview.png)

## Why it exists

Most small B2B teams do not lack ideas. They lack a system: a clear position, a few themes they stick to, a rhythm they can keep, and a way to get from a blank page to a decent draft.

Paid tools cover parts of that. Generic AI writers cover the draft, and often invent facts along the way. B2B Content OS covers the whole path with transparent rules you can read, test and change.

It is made for:

- **Founders** who write their own posts between other jobs
- **Agencies** that need a repeatable process for every client
- **Startups** building a content habit without a content team
- **Independent marketers** who want structure without another subscription

## What it does

| Tool | What you get |
| --- | --- |
| **Strategy** | A positioning statement, up to five content pillars with shares, messaging angles, a weekly rhythm and the numbers to watch, based on your industry, audience, goals and positioning |
| **LinkedIn studio** | 13 templates, 10 openings and 9 calls to action, with a feed preview and live checks |
| **X studio** | 8 single-post and 5 thread templates, counted the way X counts characters |
| **Calendar** | 30 days planned in one step, each with a first draft. Drag to reschedule, filter by platform and topic, export to CSV or any calendar app |
| **Brand voice** | Tone, vocabulary and rules that shape every new draft and check every edit |
| **Lead generation** | Post angles for each buying stage, four resource outlines, follow-up messages and qualifying questions |
| **Library** | Every draft in one place, with search, filters and duplication |

It starts with 40 ready-made topics across 8 industries, and you can add your own.

### Two principles

**It never invents facts.** Where a draft needs a result, a quote or a client, you get a highlighted `[placeholder]`. A draft does not pass its checks until you replace them all.

**Your work stays with you.** Everything is stored in your browser. There is no server, no account and no tracking. Backups are plain JSON files.

## Screenshots

| Strategy | LinkedIn studio |
| --- | --- |
| ![Strategy page](docs/screenshots/strategy.png) | ![LinkedIn studio](docs/screenshots/linkedin.png) |

| Calendar | Brand voice, dark theme |
| --- | --- |
| ![Calendar](docs/screenshots/calendar.png) | ![Brand voice](docs/screenshots/voice-dark.png) |

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/slavabeliaieva-hash/b2b-content-os.git
cd b2b-content-os
npm install
npm run dev
```

Open the address shown in the terminal, usually <http://localhost:5173>. The app opens with sample data from Millrace, a fictional company. Choose **Start with your own company** when you are ready.

The [user guide](docs/user-guide.md) walks through your first 30 minutes.

## What the output looks like

A LinkedIn opening from the myth template:

> “More onboarding emails lead to better activation.”
>
> It sounds right. It usually is not.
>
> What holds up in practice: one finished workflow teaches a customer more than ten emails.

The start of an X thread:

> **1/6** Most onboarding plans list everything a customer could do. A good one names the single thing they must do. Here is how we find it:
>
> **2/6** Pull up ten customers who renewed twice. Write down what each of them had finished by day 14. Ignore logins. Look for completed work.

More in [`examples/`](examples): [LinkedIn posts](examples/linkedin-posts.md), [X threads](examples/x-threads.md), a [strategy](examples/content-strategy.md), a [voice guide](examples/brand-voice.md), a [calendar](examples/content-calendar.csv), and a [workspace](examples/workspace.json) you can restore under **Settings and data**.

## Where the drafts come from

There is no language model inside. A draft combines a **topic** (problem, cost, myth, better idea, steps, metric), a **template**, an **opening** and an **ending**, and then passes through your **voice rules**. The same input always gives the same result, so the engine is easy to test and to trust.

That makes drafts solid starting points rather than finished posts. Your own examples are what make them worth reading. If you use an AI assistant, **Copy as AI prompt** hands it your draft, audience and voice rules.

The checks are editing aids. They do not predict reach.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm test` | Run the tests |
| `npm run check` | Lint, type-check, test and build, as CI does |
| `npm run build` | Create a static build in `dist/` |
| `npm run examples` | Rebuild the generated files in `examples/` |

Built with React 19, TypeScript, Tailwind CSS 4, Vite and Vitest.

```text
src/
  engine/      Pure functions: strategy, templates, calendar, voice, checks, export
  data/        Industries, topics, defaults and demo data
  state/       Workspace store, validation and browser storage
  components/  Reusable interface components
  pages/       One file per screen
docs/          Guides for users and contributors
examples/      Sample output and a workspace to restore
```

- [Architecture](docs/architecture.md)
- [Adding templates, topics and industries](docs/extending.md)
- [Deployment](docs/deployment.md), including free hosting on GitHub Pages
- [Publishing your copy on GitHub](docs/publishing.md)

## Contributing

You do not have to write code. A new industry pack or a sharper opening line is one of the most useful things you can add. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the [roadmap](docs/roadmap.md).

## Roadmap

Next up: several workspaces for agencies, performance notes on published posts, community template packs, and translations. See the [full roadmap](docs/roadmap.md).

## License

[MIT](LICENSE). Use it, change it, and sell services on top of it.

LinkedIn and X are trademarks of their owners. This project is not affiliated with either.
