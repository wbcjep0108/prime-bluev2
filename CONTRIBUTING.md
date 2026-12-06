# Contributing to PRIME

Use `dev` to integrate reviewed changes and `main` for releases. Give each change a short-lived branch and a pull request that a teammate can test.

## Start work

Fetch the current branches and update your local copy of `dev`. On a fresh clone, run `git switch --track origin/dev` once to set up the local tracking branch.

```bash
git fetch origin
git switch dev
git pull --ff-only
git switch -c feature/account-preferences
```

Use `feature/`, `fix/`, or `chore/` for human-authored branches. Keep each branch focused on one change or a set of changes that depend on each other.

## Review and test each commit

Check the files you changed before staging. Stage explicit paths, review the staged diff, then commit with a short description of the change.

```bash
git status --short
git diff
git add frontend/components/commerce/AccountProfile.tsx
git diff --staged
git commit -m "feat(account): save delivery contact preferences"
```

For a feature that changes behavior, include a body if it helps explain the reason or a trade-off. Use separate commits for independent fixes, features, and file moves. Leave environment files, dependency folders, build outputs, and private data out of commits.

From the repository root, use the checks that cover your change.

```bash
npm run setup
npm test
npm run build
npm run server:build
```

Use `npm run lint` for the frontend. If an existing check fails, note the affected files and explain how you validated the changed code. If the branch moves the frontend, verify the static build and the hosting project root before approving the release.

## Review, release, and clean up

1. Publish the feature branch with `git push -u origin feature/account-preferences`.
2. On GitHub, open a pull request with **base** `dev` and **head** set to the feature branch. Describe what changed, how to test it, and any remaining limitations.
3. Have a teammate review and test the changes. Merge after review and checks pass.
4. After the pull request merges into `dev`, delete its remote feature branch in GitHub. Refresh your local `dev` with `git pull --ff-only`. Use `git branch -d feature/account-preferences` to remove your local branch if Git recognizes it as merged.
5. When the team is ready to release, open a separate pull request with **base** `main` and **head** `dev`. Review and test the combined changes before releasing. Keep both long-lived branches after the merge.

GitHub maintainers can require reviews and status checks on `dev` and `main`. Follow the course rules for authorship and tool use when preparing and submitting work.

[GitHub branch and pull request reference](https://docs.github.com/en/pull-requests/reference/branches)
