# Project Instructions

1.  **Design System**: All UI components (including single-select dropdowns, multi-select dropdowns, radio buttons, checkboxes, text inputs, textareas, tables, buttons, switches, and modals) MUST strictly be implemented using Material Design 3 (MD3) style guidelines. NEVER use unstyled native HTML elements (such as raw `<select>`, raw `<input type="radio">`, or raw checkbox). All components must share unified rounded corners (`rounded-xl`/`rounded-2xl`), elevation shadows, focus rings (`ring-2 ring-primary-500/20`), smooth transitions, state layers, and dark mode support.
2.  **Date Controls**: All date range filtering components MUST use a unified standardized picker.
3.  **Architecture**: The project MUST strictly follow the MVVM (Model-View-ViewModel) architectural pattern.
4.  **Breadcrumbs**: Breadcrumb components MUST display the currently selected menu pathway explicitly.
5.  **Local Server Management**: Only ONE single local dev server task MUST be maintained at all times. NEVER launch duplicate dev server tasks on multiple ports.
6.  **Git & Deployment Control**: WITHOUT explicit user directives, NEVER push code to Git repositories or deploy to remote servers. Applies strictly to all tasks and projects.
7.  **Cloudflare Deployment Rule**: When instructed to push/deploy to cloudflare.com, '正式环境' and '生产环境' refer strictly to Cloudflare Pages Production environment (`https://dxcl-erp-pc.pages.dev`, using `--branch main --commit-dirty=true`). NEVER push or deploy to Cloudflare preview environment.
8.  **Git Push & Branch Rule**: When instructed by the user to push code to Git, directly push to the remote `dev` branch (and synchronize to `feature-cbb` as needed). Local development and direct git push can be performed on the `dev` branch without restriction.
9.  **Build Execution Rule**: WITHOUT explicit user directives, NEVER automatically run `npm run build` for packaging/builds. Only execute `npm run build` when specifically instructed by the user. Use lightweight checks like TypeScript type check (`node --max-old-space-size=8192 ./node_modules/typescript/bin/tsc --noEmit`) for code verification.
10. **Sequence Diagram Standard**: All business sequence diagrams MUST strictly follow the clean, professional visual layout shown in standard reference (clean white background, rounded colored pill header cards for participants with colored border and text, yellow pill badges for business phases/milestones, clear black circular step numbers on lifelines/arrows, clean self-loop and alt dashed blocks, and concise text). Avoid overly complicated multi-colored background grids or cluttered visual elements.


