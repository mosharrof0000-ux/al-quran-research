# Cloudflare Worker Build Failure Diagnostic Runbook

Status: diagnostic procedure only. This document does not change deployment configuration or authorize a deployment.

## Known failed builds

Cloudflare Git Integration reported these failed builds for commit `3d25e07d72fe4273e29cbbf9e2d827db61df2828`:

| Worker | Build ID | Log location |
|---|---|---|
| `al-quran-research` | `d8146b4d-a0f5-4f64-9e20-e6845bccf98a` | [Cloudflare build](https://dash.cloudflare.com/?to=/5deb168bbc31c47db041913860fce21/workers/services/view/al-quran-research/production/builds/d8146b4d-a0f5-4f64-9e20-e6845bccf98a) |
| `al-quran-research-project-agent` | `c37681b2-119c-4a46-9a28-3bc99f6cde35` | [Cloudflare build](https://dash.cloudflare.com/?to=/5deb168bbc31c47db041913860fce21/workers/services/view/al-quran-research-project-agent/production/builds/c37681b2-119c-4a46-9a28-3bc99f6cde35) |

The GitHub bot comments expose only failed status and log links, not the actual build error. Do not infer a root cause from the status alone.

## Evidence needed from each build

Capture the first failing command and surrounding output (about 30 lines before/after):

1. Failure phase: dependency install, build/bundle, or deploy.
2. Working directory / configured project root.
3. Detected package manager and lockfile.
4. Node, package manager, and Wrangler versions.
5. Exact build command, exit code, and first actionable error.
6. Wrangler config filename and Worker entrypoint.
7. Names of required variables only; never expose secret values.

Redact tokens, API keys, cookies, credentials, private URLs, account identifiers, and user data before sharing logs.

## Triage

- **Install failure:** compare package manager with committed lockfile; reproduce a clean/frozen install using the matching toolchain.
- **Missing build script:** inspect the real package manifest and configured command; do not invent a script.
- **Module or entrypoint failure:** verify project root, relative paths, case-sensitive filenames, and Wrangler `main`.
- **Config/compatibility failure:** validate the exact Wrangler config and compatibility settings with the same Wrangler version, without deploying.
- **Missing variable:** identify only its name and whether it is build-time or runtime. Never print or request its value.
- **Deploy-only failure:** distinguish compilation from Cloudflare authorization, bindings, account configuration, or deployment policy. Do not retry Production deployment as a diagnostic experiment.

## Safe reproduction and correction

1. Obtain both logs and identify the first real error in each.
2. Inspect the actual project roots, package manifests, lockfiles, build scripts, and Wrangler configs at the failing commit.
3. Reproduce install and compilation in a credential-free local/CI environment.
4. Determine whether failures share a cause; do not assume they do.
5. Make the smallest correction on a dedicated non-production branch.
6. Add credential-free CI checks for the real build command(s), without `wrangler deploy`, Cloudflare tokens, Production environments, or D1 access.
7. Verify both Worker builds independently and preserve logs.
8. Keep the correction in a Draft PR for review.

## Safety boundaries

- Never run `wrangler deploy` or trigger Production deployment to collect diagnostics.
- Never change Cloudflare secrets, Production variables, routes, bindings, or Git integration settings as part of diagnosis.
- Never write remote D1, apply remote migrations, or seed remote data.
- Never alter canonical Quran text, stored translations, research records, schema, or migrations.
- Keep AI linguistic research labelled `AI_RESEARCH_PROVISIONAL`.
- Preserve both manual and automatic workflow modes.
- A passing local build is not approval to merge or deploy.

## Related CI context

The credential-free D1 Local Preflight passed on the experimental revision. The legacy D1 Provision/Deploy push run had zero jobs and therefore did not execute a D1 test. These results are separate from the Cloudflare build failures above.
