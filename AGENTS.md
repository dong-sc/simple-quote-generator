# Development notes

- Files listed in `casework-shared.json` are copies of the Casework shared kit (`dong-sc/dong-tools-suite` → `shared/casework-react/`). Do not edit them here; edit the kit, run `npm run casework:sync` there, then open PRs in all three tools. Tool-specific values live in `src/tool.config.ts` and `src/styles/tool.css`.
