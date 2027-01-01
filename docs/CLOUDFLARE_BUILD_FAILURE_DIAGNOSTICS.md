# Cloudflare Worker Build Failure Diagnostic Runbook

Status: diagnostic procedure only. This document does not change deployment configuration or authorize a deployment.

## Known failed builds

These Cloudflare Git Integration build records were reported for commit `3d25e07d72fe4273e29cbbf9e2d827db61df2828`:

| Worker | Build ID | Log location |
|---|---|---|
| `al-quran-research` | `d8146b4d-a0f5-4f64-9e20-e6845bccf98a` | [Cloudflare build](https://dash.cloudflare.com/?to=/5deb168bbc31c47db041913860fce21/workers/services/view/al-quran-research/production/builds/d8146b4d-a0f5-4f64-9e20-e6845bccf98a) |
| `al-quran-research-project-agent` | `c37681b2-119c-4a46-9a28-3bc99f6cde35` | [Cloudflare build](https://dash.cloudflare.com/?to=/5deb168bbc31c47db041913860fce21/workers/services/view/al-quran-research-project-agent/production/builds/c37681b2-119c-4a46-9a28-3bc99f6cde35) |

The GitHub status comments identify failed builds but do not expose their actual error output. Do not guess a root cause from a red deployment status.

## Evidence to capture for each build

Capture the first failing command and approximately 30 lines before and after it, including:

1. Build status and phase: dependency install, build/bundle, or deploy.
2. Working directory / project root.
3. Detected package manager and exact lockfile.
4. Runtime versions (Node, npm/pnpm/yarn, Wrangler).
5. Exact build command, exit code, and first actionable error.
6. Wrangler config filename and selected Worker entrypoint.
7. Names of required build variables only. Never copy secret values, tokens, credentials, or environment dumps.

Redact account identifiers, private URLs, tokens, API keys, cookies, and any user data before sharing logs.

## Triage decision tree

- **Install fails:** verify package manager against committed lockfile; reproduce with the matching frozen/clean install command; check dependency availability and supported Node version.
- **Build command missing:** compare Cloudflare's configured build command with the repository's actual scripts; do not invent a script or change the setting until the project configuration is inspected.
- **Module / entrypoint resolution fails:** verify project root, relative paths, case-sensitive filenames, and Wrangler `main` entrypoint.
- **Wrangler config parse / compatibility fails:** validate the exact config file and compatibility settings using the same Wrangler version, without deploying.
- **Missing environment variable:** record only the variable name and whether it is expected at build time or runtime. Never print or request its value in logs.
- **Deploy-only failure:** separate successful compilation from Cloudflare authorization, account binding, resource binding, or deployment policy. Do not retry production deployment as a diagnostic experiment.

## Safe reproduction and correction

1. Obtain the two build logs and identify the first real error for each Worker.
2. Inspect each Worker's actual project root, package manifest, lockfile, build script, and Wrangler configuration from the exact failing commit.
3. Reproduce dependency installation and compilation in a credential-free local/CI environment.
4. Determine whether the failures share a cause. Do not assume they do.
5. Make the smallest correction on a dedicated non-production branch.
6. Add a credential-free CI preflight that installs dependencies reproducibly and runs the real build command(s), without `wrangler deploy`, Cloudflare API tokens, production environments, or D1 access.
7. Verify both Worker builds independently and preserve their logs/artifacts.
8. Keep changes in a Draft PR for review.

## Explicit safety boundaries

- Never run `wrangler deploy` or trigger a production deployment to collect diagnostics.
- Never change Cloudflare secrets, production variables, routes, bindings, or Git integration settings as part of this runbook.
- Never write to remote D1, apply remote migrations, or seed remote data.
- Never alter canonical Quran text, stored translations, research records, database schema, or migrations.
- Keep AI linguistic research labelled `AI_RESEARCH_PROVISIONAL`.
- Keep manual and automatic workflow modes available; do not silently remove either.
- A passing local build is not approval to merge or deploy.

## Current related CI evidence

The repository's credential-free D1 Local Preflight passed on the same experimental revision. The legacy D1 Provision/Deploy push run had zero jobs and therefore did not execute a D1 test. These results are separate from the two Cloudflare build failures above.
