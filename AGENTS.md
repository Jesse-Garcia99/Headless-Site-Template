# Site quality contract

Every agent changing this site must leave its affected pages more complete than it found them. Make safe, in-scope updates directly rather than merely reporting obvious omissions.

- Before shipping, run `npm run build`, `npm run audit:seo`, `npm run audit:responsive`, `npm run audit:a11y`, and `npm run audit:discovery`. `audit:a11y` is the accessibility-tagging checklist (html lang, skip link + target, main landmark, alt attributes, accessible names on links/buttons, labelled form controls and navs, iframe titles, heading order, tabindex hygiene, table headers, media captions). `audit:seo` is the production-build checklist (titles, descriptions, canonicals, headings, alt text, breadcrumbs, favicon, social image, robots, sitemap, llms.txt, 404, structured data, no Vite overlay, no source maps, no placeholder copy, internal links, JS budget). `audit:responsive` is the breakpoint checklist (viewport meta, no unguarded fixed widths above ~380px, tables/pre/images can't overflow small screens, root overflow isn't masked). Custom domain attachment in Cloudflare remains a human step.
- On a new site's first push to `main`, `.github/workflows/launch-issues.yml` files the launch checklist as individual GitHub issues. Run `npm run launch:issues` only when local backfill is needed, then work them one at a time.
- `.github/workflows/recurring-issues.yml` renews the manual production checks monthly, but never duplicates an open recurring issue. Automated build, localization, security, accessibility, and agent-readiness checks stay in their own workflows.
- On project init, install the standard agent tooling: `npm i -D impeccable && npx impeccable install` (design anti-pattern detection + skills) and `uv tool install graphifyy` then `graphify update .` (builds `graphify-out/`). Both tools' output is regenerable — never commit it: `graphify-out/`, `.impeccable/`, `**/skills/impeccable/`, `**/agents/impeccable-*`, `**/hooks/impeccable.json`, `.cursor/hooks.json`, and `.codex/hooks.json` are all gitignored; only the npm devDependency and ignore rules belong in git. Then use them when relevant: `graphify query "<question>"` before raw file browsing, `graphify path "<A>" "<B>"` for relationships, `graphify explain "<concept>"` for focused concepts, `graphify-out/wiki/index.md` for navigation; re-run `graphify update .` after modifying code. Run `npx impeccable detect` before shipping visual/UI changes.
- Keep `src/content/site.json` accurate: `siteUrl` must be the production HTTPS custom domain; set `socialImage`, `favicon`, and local-business details before launch.
- Every indexable page needs one descriptive `h1`, a unique title and description, a canonical URL, and crawlable internal links. Use the shared metadata helpers rather than hand-writing tags.
- Provide meaningful alt text for informative images. Decorative images must use an empty alt string deliberately.
- Add new public pages to `app/sitemap.ts`; do not include previews, admin, API endpoints, or 404 pages.
- Preserve `app/robots.ts`, `app/sitemap.ts`, `app/not-found.tsx`, structured data, and social metadata when refactoring.
- Preserve `worker/index.ts` agent delivery: every public HTML page must retain its generated Markdown counterpart, `Accept: text/markdown` must return that counterpart with `Vary: Accept`, and the Content Signals policy must be sent both in `robots.txt` and response headers. Do not expose `/__agent-markdown/` directly.
- Do not hand-edit `out/` or its `/__agent-markdown/` directory. `npm run build` regenerates both the static site and the Markdown representations.
- Never add development overlays, placeholder copy, source maps, or unhandled console errors to production. Keep client JavaScript minimal and lazy-load optional interactivity.
- When a task uncovers a crawler, accessibility, metadata, or console issue that can be fixed safely in the touched code, fix it in the same change and rerun validation.
- Never publish a discovery document (`.well-known/agent-card.json`, `openapi.json`, `.well-known/api-catalog`, `.well-known/agent-skills/index.json`, `.well-known/mcp/server-card.json`) describing an endpoint, capability, or issuer that doesn't actually exist and work. The `discovery` config in `src/content/site.json` ships empty; only fill in a section once the thing it describes is real. See docs/agent-operations.md for the full contract.

Read [docs/agent-operations.md](docs/agent-operations.md) before launch work, deployment changes, or adding routes. It separates one-time launch setup from recurring change requirements.

Deployment tasks still require a human with provider access: attach the custom domain, set the production `SITE_URL`, submit the generated sitemap in Search Console, and resolve provider-reported indexing or DNS errors.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
