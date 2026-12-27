# HakoJam

Live: https://meshqc.github.io/hakojam/

**See what people are building, whoever they are.**

With AI, making software has spread far beyond programmers: to teachers, doctors, artists, shop owners and
everyone in between. GitHub holds their work, but it is built for reading code. HakoJam (*hako* is Japanese for
box) opens the box: you see what each project looks like and does, try it, and find people who could use a hand.

Today you open a GitHub repo, read the README, then go open the website separately to see what it actually is.
HakoJam flips that around: every post is a project you can *see* first (screenshots, demo GIFs, the live site)
and read in one human sentence: what it does. The code, issues and contributing come after.

## Run it

```bash
npm install
npm run dev        # http://localhost:5199
```

## What's in the prototype (v0)

| | |
|---|---|
| **Homepage** | The museum's front garden: each tab is a different time of day (`src/assets/garden`, rendered from the 3D scene), and projects hang below as framed pictures. |
| **Robot** | Every 6 hours it finds projects on GitHub, opens each product in a real browser, photographs it (desktop, whole page, phone), and tests whether it runs inside HakoJam. Visitors get finished files, so browsing never hits GitHub's rate limit. |
| **Feed** | Masonry, image-first cards. Each picture is the best screenshot in the README, or the robot's photo of the product. Projects with nothing to show are left out. |
| **For you** | Hand-picked starter projects with human one-liners (`src/seed.ts`), then the whole collection: popular, rising, new, and topics like self-hosted, AI, games, macOS. Lists, courses and docs are skipped. Category chips filter everything. |
| **Museum** | A 3D sky garden you walk through as a little cloaked painter. 24 projects hang as paintings around a great cherry tree, in a meadow of twelve kinds of flower; step up to one (E, click or tap) and the **real product runs inside the frame**. Five collections, at different times of day: Curator’s picks, For you, Trending, Fresh this week, and Lend a hand, where each label says what the makers need. WASD/arrows, Shift to run, Space to jump, drag to look; on phones, drag left to walk and right to look. Sites that refuse embedding show their picture and a link. Code in `src/museum/`, plain three.js, loaded only when opened. |
| **Trending / Fresh this week** | From the collection: projects under 45 days old by stars, and projects under 10 days old. |
| **Search** | Searches the collection instantly. One button widens it to all of GitHub. |
| **Lend a hand** | Open requests for help from across the collection, each next to a picture of the product. Filter by beginner-friendly, topic and language; tasks somebody is already on are hidden first. The robot saves room for small projects that ask for help. |
| **Project page** | Left: what it looks like (README screenshots, the whole live page to scroll, how it looks on a phone, and **Try it live** where the site allows it). Right: what it is (pitch, stats, topics), Like / Save / Share, then tabs: **About** (README), **Contribute** (fork, browser editor, Codespace, clone command, "good first issue" / "help wanted" list), **Comments**. |
| **Share a project** | Paste a repo link → it pulls description, homepage, README images, stats → you pick a cover, write the one-liner, tag it, post. |
| **Deep links** | `#/p/owner/name` opens a project directly, `#/museum` opens the museum, `#/help` opens Lend a hand. |

### Prototype limits (on purpose)
- **No backend yet.** Likes, saves, comments and posts live in the browser's localStorage, so they're just yours.
- **GitHub's API is only used** when you search all of GitHub, share a project, or open a link to a project that isn't in the collection.

## The robot

Free by design: GitHub Actions costs nothing on a public repo, the collection is stored as a file on the
[`catalog` release](https://github.com/Meshqc/hakojam/releases/tag/catalog), and GitHub Pages serves it.

```bash
npm run robot     # needs Google Chrome and GITHUB_TOKEN; writes to public/catalog
```

`ROBOT_MINUTES`, `ROBOT_WORKERS` and `ROBOT_MAX` (1,500 projects) set its limits. Without a collection of its
own, `npm run dev` shows the live site's. If the repo sees no commits for 60 days, GitHub pauses the
schedule; turn it back on under Actions → Robot.

## Code map

```
src/
  github.ts        GitHub API + README parsing (cover picking, image filtering, URL resolving), caching
  seed.ts          curated starter projects + category tags
  social.tsx       likes / saves / comments / posts (localStorage — swap for a real API later)
  App.tsx          tabs, chips, search, column feed + endless scroll, deep links
  catalog.ts       the robot's collection: loading, pictures, trending, search
  components/
    Card.tsx         feed card (lazy README cover lookup)
    ProjectSheet.tsx project page: media / live preview / about / contribute / comments
    LendAHand.tsx    open requests for help, with filters
    Composer.tsx     "Share a project" flow
    Museum.tsx       the museum's screen: collections, wall label, live site in the frame
  museum/          the 3D garden: engine (walking, camera), world, sakura (the cherry tree), flowers, avatar, paintings, moods (time of day)
```

```
robot/
  collect.mjs      GitHub searches, fresh numbers, beginner issues
  photograph.mjs   pictures of each product, and the runs-in-a-frame test
  run.mjs          ties it together: new projects first, then the oldest pictures
```

## Roadmap ideas

**v1: make it social for real**
- Sign in with GitHub (OAuth) → real profiles, your repos one tap away to post, authenticated API (5,000 req/h).
- Backend + DB (e.g. Supabase / Postgres): shared feed, likes, comments, follows, notifications.
- "Verified maker" badge when the poster has push access to the repo.
- Short clips of the live product, recorded by the robot, so cards move as you scroll.
- Ranking: For-you feed by follows + topics + engagement; "Show & tell" posts for updates/releases.

**v2: contribute from your phone with Claude Code**
- On a project's Contribute tab: pick an issue (or describe an idea), Claude Code works in a cloud sandbox,
  shows the diff + a preview, you approve → it pushes a branch and opens the PR under your GitHub account.
- Comments can turn into issues ("make this a request") so feedback flows back to the repo.
- Maintainer side: see PRs that came from the feed, and approve/merge from mobile.

**Mobile app**
- The UI is already mobile-first (2-column feed, full-screen project page). Next: wrap in React Native / Expo
  or ship as a PWA first.

## Open questions
- Only projects with a live product, or also libraries/CLIs (show a terminal recording instead)?
- Who can post: anyone, or only people with access to the repo?
