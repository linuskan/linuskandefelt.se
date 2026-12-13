# linuskandefelt.se

Linus Kandefelts personliga webbplats.

- `site/` är hela sajten. Allt i den mappen publiceras.
- `wrangler.jsonc` talar om för Cloudflare att `site/` ska publiceras som statiska filer.

Varje push till `main` publiceras automatiskt via Cloudflare.

## Skyddsnät

- `scripts/check.mjs` kontrollerar filer, länkar, JSON-LD och sitemap. Kör den lokalt med `node scripts/check.mjs`. Sätt `node scripts/check.mjs` som Build command i Cloudflare, så avbryts bygget om något är fel och den gamla sajten ligger kvar.
- `site/_headers` sätter säkerhets- och cacherubriker (inklusive Content-Security-Policy).
- `site/404.html` visas när en sida saknas.
