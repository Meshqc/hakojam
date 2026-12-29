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
| **Homepage** | The museum's front garden: each tab is a different time of day (`src/assets/garden`, rendered from the 3D scene), and projects hang below. See `DESIGN.md` for colors, type and components. |
| **Robot** | Every 6 hours it finds projects on GitHub, opens each product in a real browser, photographs it (desktop, whole page, phone), and tests whether it runs inside HakoJam. Visitors get finished files, so browsing never hits GitHub's rate limit. |
| **Feed** | Masonry, image-first cards. Each picture is the best screenshot in the README, or the robot's photo of the product. Projects with nothing to show are left out. |
| **Explore** | Browse by category (Design & video, Music & audio, Games…), each with specific topics such as "Photo editing" or "Classic consoles", or see them all on one page with **All topics**. Order the wall **Mixed** (kinds of projects and famous/unknown ones take turns), **Most starred** of all time, or **Hidden gems** (200 to 3,000 stars, high quality score), or press **Surprise me** for 12 projects from all over, with no repeats until you've seen them all. |
| **Ideas** | For people who have an idea rather than a category. Type it in your own words ("plan a trip") and simple word matching, no AI, finds topics and projects that might help, or start from one of 20 ideas such as "Replace an app I pay for". They fill themselves by rule. |
| **How projects are picked** | Nobody handpicks. The robot searches every topic at three levels of fame; rules in `src/topics.ts` and `src/goals.ts` sort, score and filter what it finds. Something odd on the wall? Add it to `HIDDEN` in `src/goals.ts`. The 24 projects in `src/seed.ts` are only for when the collection can't load. |
| **Museum** | A 3D sky garden you walk through as a little cloaked painter. 24 projects hang as paintings around a great cherry tree, in a meadow of twelve kinds of flower; step up to one (E, click or tap) and the **real product runs inside the frame**. Two places: **Explore**, the garden, with a bit of every idea in carved gold and green frames, and **Lend a hand**, a woodworker's shop full of things to mend. The two are joined: a side path leads to the shop's cottage, and you walk through its door either way. Each piece in the shop is one open request: a wooden bird is a good first fix, a cart a regular job, and an ivy-covered boat has waited over 60 days. WASD/arrows, Shift to run, Space to jump, drag to look; on phones, drag left to walk and right to look. Sites that refuse embedding show their picture and a link. Code in `src/museum/`, plain three.js, loaded only when opened. |
| **Light and dark** | White or black pages, following your device until you use the switch. The museum keeps its own light. |
| **Search** | Searches the collection instantly. One button widens it to all of GitHub. |
| **Lend a hand** | Open requests for help from across the collection, each next to a picture of the product. Filter by beginner-friendly, topic and language; tasks somebody is already on are hidden first. The robot saves room for small projects that ask for help. |
| **Project page** | Left: what it looks like (README screenshots, the whole live page to scroll, how it looks on a phone, and **Try it live** where the site allows it). Right: what it is (pitch, stats, topics), Like / Save / Share, then tabs: **About** (README), **Make yours** (say what you'd change and copy a message that gets an AI tool started on your own version; it's a filled-in template, so no AI runs here and it costs nothing), **Contribute** (fork, browser editor, Codespace, clone command, "good first issue" / "help wanted" list), **Comments**. |
| **Share a project** | Paste a repo link → it pulls description, homepage, README images, stats → you pick a cover, write the one-liner, tag it, post. |
| **Deep links** | `#/p/owner/name` opens a project directly, `#/museum` opens the museum, `#/help` opens Lend a hand, `#/ideas` opens Ideas. |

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
  topics.ts        the map: categories, their topics and the rules that sort projects (the robot uses it too)
  goals.ts         broad goals for mixing, quality score and the hide list (the robot uses it too)
  explore.ts       order, Surprise me, ideas and matching an idea in your own words
  make.ts          Make your own: the message to paste into an AI tool, and licenses in plain words
  seed.ts          the museum's 24 picks, and Lend a hand's topics
  social.tsx       likes / saves / comments / posts (localStorage — swap for a real API later)
  App.tsx          tabs, categories, search, endless scroll, deep links
  theme.ts         light and dark
  catalog.ts       the robot's collection: loading, pictures, open tasks, search
  components/
    Card.tsx         feed card (picture in Cover.tsx, columns in Masonry.tsx)
    ProjectSheet.tsx project page: media / live preview / about / make yours (MakeYourOwn.tsx) / contribute / comments
    LendAHand.tsx    open requests for help, with filters
    Composer.tsx     "Share a project" flow
    Museum.tsx       the museum's screen: collections, wall label, live site in the frame
  museum/          the 3D places: engine (walking, camera), room (what a place must offer), world (the garden), cottage (the shop from outside, its path and signs), workshop (Lend a hand), sakura (the cherry tree), flowers, avatar, paintings, frame (the carving), moods (time of day)
```

```
robot/
  collect.mjs      GitHub searches for every topic and level of fame, fresh numbers, beginner issues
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
