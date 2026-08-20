# Project Instructions

1.  **Design System**: All UI components MUST be implemented using Material Design 3 (MD3) style guidelines.
2.  **Date Controls**: All date range filtering components MUST use a unified standardized picker.
3.  **Architecture**: The project MUST strictly follow the MVVM (Model-View-ViewModel) architectural pattern.
4.  **Breadcrumbs**: Breadcrumb components MUST display the currently selected menu pathway explicitly.
5.  **Local Server Management**: Only ONE single local dev server task MUST be maintained at all times. NEVER launch duplicate dev server tasks on multiple ports.
6.  **Git & Deployment Control**: WITHOUT explicit user directives, NEVER push code to Git repositories or deploy to remote servers. Applies strictly to all tasks and projects.
7.  **Cloudflare Deployment Rule**: When instructed to push/deploy to cloudflare.com, '正式环境' and '生产环境' refer strictly to Cloudflare Pages Production environment (`https://dxcl-erp-pc.pages.dev`, using `--branch main --commit-dirty=true`). NEVER push or deploy to Cloudflare preview environment.
8.  **Git Push & Branch Merge Rule**: When instructed by the user to push or merge code to Git, automatically push to `feature-cbb` and synchronize/push the merged result to the `dev` branch directly without requiring manual user intervention.
9.  **Build Execution Rule**: WITHOUT explicit user directives, NEVER automatically run `npm run build` for packaging/builds. Only execute `npm run build` when specifically instructed by the user. Use lightweight checks like TypeScript type check (`node --max-old-space-size=8192 ./node_modules/typescript/bin/tsc --noEmit`) for code verification.


