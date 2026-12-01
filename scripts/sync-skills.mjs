// Copies the skills from sura-frontend/.claude/skills to the workspace folder (../.claude/skills)
// so Claude Code finds them when opened at the workspace root. The repo copy is the real one:
// edit there, then run `node sura-frontend/scripts/sync-skills.mjs`.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const from = fileURLToPath(new URL('../.claude/skills', import.meta.url))
const to = fileURLToPath(new URL('../../.claude/skills', import.meta.url))
if (!existsSync(from)) throw new Error(`No skills at ${from}`)
for (const name of ['sura', 'sura-feature', 'sura-design', 'sura-writing', 'sura-release']) {
  rmSync(`${to}/${name}`, { recursive: true, force: true })
}
mkdirSync(to, { recursive: true })
cpSync(from, to, { recursive: true })
console.log(`Skills copied to ${to}`)
