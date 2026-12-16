# Notes for Claude

## Git workflow

- Never commit or push to the default branch (`main`/`master`) directly. It changes only through merged pull requests.
- Work on `develop`: commit directly there and push it. When it's ready, open a PR from `develop` to the default branch with `gh pr create`. Don't merge it unless asked.
- Do git and GitHub work from the terminal (`git`, `gh`) so it's attributed to the repo owner.
- Don't push `claude/...`, `worktree-...`, `backup/...` or other throwaway branches.
- No "Co-Authored-By: Claude", "Generated with Claude Code", or links to Claude sessions/threads in commits, PRs, issues or comments. The README already notes that Claude assists development.
