# Vercel Agent Skills integration

This project includes scripts for managing Vercel's open agent-skills ecosystem. The `vercel-labs/skills` repository is the CLI/installer; the reusable skill pack is `vercel-labs/agent-skills`.

## Install all skills for supported coding agents

Requires Node.js 22.20 or later for the Skills CLI. From this project directory run:

```bash
npm run skills:install:all
```

Other commands:

```bash
npm run skills:list
npm run skills:update
```

The installer places agent instruction files in the project (normally under `.agents/skills/`) and creates/updates `skills-lock.json`. It may link skills to supported coding agents on the development machine. Commit `skills-lock.json` if you want reproducible installs; the installed skill copies are ignored by Git when `--gitignore` is used.

## Important distinction

Agent Skills are instructions for coding agents such as supported IDE/CLI agents. They are not ready-made browser features, AI models, video codecs, or APIs. Installing them helps developers build and maintain SANAA AI UNIVERSE; it does not automatically add every skill as a button or capability for website visitors. Each visitor-facing feature still needs its own implementation, backend, and (where applicable) API credentials.

Review each skill and its security-audit findings before using it. Do not put secrets in frontend files or GitHub.
