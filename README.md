# Alderwood Academy — Interactive Portfolio RPG

An interactive isometric pixel-art portfolio RPG for **Kanlayanee Sangnaree (Pang)** and her black cat familiar, extending the Alderwood Academy baseline.

## Open & Test in VS Code

1. Open `alderwood-academy.code-workspace` in VS Code (`File` → `Open Workspace from File...`).
2. Run the app using **Run and Debug** (`Start Vite Dev Server` or `Install & Start Dev Server`) or **Terminal → Run Task**:
   - `Dev Server (npm run dev)` — starts Vite at `http://localhost:3000`
   - `Run Unit Tests (npm test)` — runs Vitest (`vitest run`)
   - `Watch Tests (npm run test:watch)` — runs Vitest in watch mode
   - `Typecheck (npm run lint)` — runs `tsc --noEmit`
   - `Build Production (npm run build)` — builds `dist/` and copies `src/assets/`

## Scripts

- `npm install` (uses `.npmrc` with `legacy-peer-deps=true` for Vite 8 + esbuild compatibility)
- `npm run dev` — start local dev server on port 3000
- `npm test` — run unit & component tests
- `npm run lint` — TypeScript typechecks the API/server and Vite client configurations
- `npm run build` — production build

## Vercel Functions

The API function is native Node ESM. Relative imports in its deployed graph use
`.js` specifiers; TypeScript and Vite resolve those specifiers to the source
`.ts` modules during local development and builds.

`tsconfig.json` is intentionally scoped to the Vercel API/server graph. Browser
types, including `vite/client`, live in `tsconfig.client.json` so function
compilation does not depend on Vite client declarations.

## Implemented Milestones

- **Milestone 0**: VS Code workspace (`alderwood-academy.code-workspace`, `.vscode/tasks.json`, `.vscode/launch.json`), Vitest + Testing Library test harness.
- **Milestone 1**: Approved pixel-art sprites for **Pang** and her **black cat familiar** (`src/assets/sprites/`), state machine (`src/domain/characterState.ts`), canvas renderer (`src/rendering/characterRenderer.ts`), click/button/keyboard (`P`) cat petting, and `CompanionCorner` inside room interiors.
