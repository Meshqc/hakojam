# Contributing to Meshfeed

**Update your code to the latest `main` before you add changes.** GitHub enforces this: a pull
request can't be merged while its branch is behind `main`.

1. Before you start, get the latest code and make a branch from it:

   ```bash
   git fetch origin
   git switch -c my-change origin/main
   ```

2. Make your change, and run the same checks GitHub will:

   ```bash
   npm run build
   npm test                # rules for the site and the robot
   npm run test:browser    # the built site in Chrome (needs Google Chrome)
   ```

3. Before you open or merge the pull request, bring in anything new from `main`:

   ```bash
   git fetch origin
   git merge origin/main
   ```

   If both sides changed the same lines, keep both people's work, then run the checks again.

4. Push your branch and open a pull request. The `check` job has to pass before it can merge: it builds the
   site, runs the tests, and fails if browsing the feed ever calls GitHub's API again.

Merging to `main` publishes the live site. Never force-push to `main`.
