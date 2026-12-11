# nexa-frontend

Network of EXtensible Applications Frontend Repository

Web UI for NEXA: short links, image to PDF, and PDF merging. It calls
[nexa-backend](https://github.com/Kowan-Enjoyer/nexa-backend) directly from the browser.

Stack: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4, shadcn/ui (Base UI).

## Prerequisites

- Node.js **24.15 or newer** (see `.nvmrc`; with nvm: `nvm install && nvm use`). Vitest 5 and jsdom 31 need it.
- pnpm (version pinned in `package.json` → `packageManager`).

## Run locally

```bash
pnpm install
cp .env.example .env.local    # first time only
pnpm dev                      # http://localhost:3000
```

`NEXT_PUBLIC_*` variables are inlined at **build** time, so changing them requires a rebuild. `NEXT_PUBLIC_SHORT_LINK_URL` is optional: it defaults to `NEXT_PUBLIC_API_URL` (the backend serves short links) and is shown in front of the custom-ending field.

## Scripts

| Command                             | What it does                                                                                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Development server                                                                                                                            |
| `pnpm build` / `pnpm start`         | Production build / serve it                                                                                                                   |
| `pnpm lint`                         | ESLint                                                                                                                                        |
| `pnpm format` / `pnpm format:check` | Prettier (with Tailwind class sorting)                                                                                                        |
| `pnpm typecheck`                    | Generates route types, then runs `tsc`                                                                                                        |
| `pnpm test`                         | Unit and component tests (Vitest)                                                                                                             |
| `pnpm e2e`                          | End-to-end tests (Playwright) against a production build. Run `pnpm build` first; the first time, run `pnpm exec playwright install chromium` |

CI runs lint, format check, typecheck, tests, build and the E2E suite.

## Docker image

`Dockerfile` builds a standalone production image. `NEXT_PUBLIC_*` values are baked in at build time:

```bash
docker build -t nexa-frontend \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example \
  --build-arg NEXT_PUBLIC_SITE_URL=https://www.example .
```

The `Image` workflow publishes it to `ghcr.io/kowan-enjoyer/nexa-frontend` on every push to `main` (tag `main`) and `dev` (tag `dev`), using the repository variables `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` (Settings → Secrets and variables → Actions → Variables). Deployment is described in nexa-backend's `deploy/README.md`.

## Security headers

`next.config.ts` sends a Content Security Policy and other security headers with every page. The policy allows scripts, styles, fonts and images from this site only (plus `blob:`/`data:` images for upload previews), and network requests only to this site and the backend (`NEXT_PUBLIC_API_URL`, read at build time). A new third-party service (analytics, fonts from a CDN, an error tracker) needs its origin added there, or the browser blocks it. Inline scripts stay allowed: nonces would make every page render dynamically (see the Next.js CSP guide).

`pnpm e2e` also runs automatic accessibility checks (axe, WCAG 2.1 A/AA) on every page.

## Project layout

```
src/
├── app/          # routes (App Router): /, /shorten, /image-to-pdf, /merge-pdf, /privacy; sitemap, robots, Open Graph image
├── components/   # site components; ui/ holds shadcn components
│   └── file-tool/     # shared UI of every file tool (pick, reorder, upload, download)
├── features/     # one folder per tool: its components, API calls and tests
│   ├── shortener/
│   ├── image-to-pdf/  # config for the shared file-tool UI
│   └── merge-pdf/     # config for the shared file-tool UI
└── lib/
    ├── env.ts         # validated NEXT_PUBLIC_* config
    ├── tools.ts       # tool registry: home page and nav are built from it
    ├── api-client.ts  # JSON client for the backend, ApiError
    ├── upload.ts      # file upload with progress (XMLHttpRequest), errors as ApiError
    ├── files.ts       # upload limits (mirror the backend's) and file checks
    └── object-url.ts  # blob: URLs for previews and downloads, freed automatically
e2e/              # Playwright tests
```

To add a tool: add an entry to `src/lib/tools.ts`, put its code under `src/features/<tool>/`, and create its page under `src/app/`.

File tools reuse `<FileToolPage config={...} />` from `components/file-tool/`. A tool only supplies its config: accepted types, minimum file count, backend endpoint, output file name, preview style and button text. The limits in `lib/files.ts` mirror the backend's `MAX_FILES_PER_REQUEST`, `MAX_FILE_SIZE_MB` and `MAX_REQUEST_SIZE_MB`; change both together.

E2E tests mock the backend in the browser (`page.route`), so CI needs no running API. To try the real flow, start nexa-backend locally (see its README) and use `pnpm dev`.

`AGENTS.md` is generated by Next.js for coding agents; `next dev` rewrites it.
