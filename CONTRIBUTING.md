# Contributing to Meshfeed

**Update your code to the latest `main` before you add changes.** GitHub enforces this: a pull
request can't be merged while its branch is behind `main`.

1. Before you start, get the latest code and make a branch from it:

   ```bash
   git fetch origin
   git switch -c my-change origin/main
   ```

2. Make your change, and check that `npm run build` passes.

3. Before you open or merge the pull request, bring in anything new from `main`:

   ```bash
   git fetch origin
   git merge origin/main
   ```

   If both sides changed the same lines, keep both people's work, then build again.

4. Push your branch and open a pull request. The `check` build has to pass before it can merge.

Merging to `main` publishes the live site. Never force-push to `main`.
