# OPC AI Workbench

OPC is a local-first, human-confirmed AI workbench that connects real work, projects, tasks, Codex candidate outputs, project retrospectives, and knowledge distillation.

## What it does

- `Today`: prioritize overdue, due, waiting, and recommended work.
- `Projects`: manage goals, structured tasks, metrics, checklists, schedules, dependencies, and closeout.
- `Content`: read the optional local content-production workflow when configured.
- `Knowledge & AI`: review facts, promote raw material, generate distillation proposals, and confirm formal knowledge.
- `Runs`: inspect and accept Codex candidate artifacts.

AI output is never treated as completed work or confirmed knowledge without a human decision.

## Current status

The local JSON mode is the working default. Supabase collaboration, the Feishu bot, and the local Codex runner have implementation scaffolding and require environment configuration plus real integration acceptance before they should be treated as enabled.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm test
npm run dev -- -p 3002
```

Open `http://localhost:3002/start` for a new isolated workspace.

The optional Tauri shell reuses this same service and data. See [desktop and local deployment](docs/desktop-local-deployment.md) for the small window, tray, notifications, LAN startup, health checks, backup, and restore.

## Data and privacy

Runtime data, credentials, private knowledge, browser state, generated artifacts, and local experiments are excluded from Git. New workspaces are stored under `data/workspaces/<workspace-id>/` and are not committed.

Do not publish `.env.local`, `data/opc/`, real workspace data, private Markdown knowledge, cookies, authentication state, or Codex session databases.

## Documentation

- [System overview](docs/OPC_AI协作型工作台_系统全景与对外讲解.md)
- [Multi-task development plan](docs/OPC_V1_Codex多任务开发拆分.md)
- [Setup and handoff guide](docs/OPC_个人AI工作台_搭建与交接手册.md)
- [Feishu bot](docs/feishu-bot.md)
