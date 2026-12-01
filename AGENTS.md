# Working on Sura (any coding agent)

Read `CLAUDE.md` in this folder. It is the project brain for every tool, not just Claude: house
rules, layout, roles, commands and known gotchas. Then read `docs/PROJECT_MEMORY.md`.

The skills in `.claude/skills/*/SKILL.md` are plain Markdown. If your tool doesn't load skills,
open the one that fits the task and follow it:

- `sura`: the everyday routine (orient → investigate → build → check → update the brain → report)
- `sura-feature`: adding a feature across API + website, with copy-paste recipes
- `sura-design`: tokens, components, page patterns, previews
- `sura-writing`: how Sura sounds (UI text, docs, posts, commits)
- `sura-release`: checks, commits, deploys, Updates post

Never add AI attribution to commits or PRs. Never put secrets in tracked files.
