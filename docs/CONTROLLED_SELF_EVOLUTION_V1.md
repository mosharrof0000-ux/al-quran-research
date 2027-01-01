# Controlled Self-Evolution v1

## Purpose

Give the research assistant meaningful freedom to inspect its own behavior, identify weaknesses, propose code changes, challenge evaluation criteria, and present evidence for alternative criteria—without silently changing production or canonical research data.

## Two operating modes

- **Manual:** a user/operator initiates a proposal or evaluation run.
- **Automatic:** an experimental agent may prepare eligible proposals and run checks automatically inside an isolated sandbox.

Both modes are available. Automatic mode does not mean unattended production changes. Neither mode can merge to `main`, deploy a Worker, or mutate D1 without explicit human approval.

## AI freedom to challenge tests

The AI may:
1. Explain why an existing benchmark is incomplete, biased, outdated, or measuring the wrong capability.
2. Propose new criteria, weights, test cases, and alternative evaluation methods.
3. Run old and proposed benchmark versions side by side.
4. Present counterexamples, supporting evidence, uncertainty, and trade-offs.
5. Recommend adopting, rejecting, or revising a proposed benchmark.

A benchmark change is additive and versioned. The old criteria and historical results remain available. Scores from different benchmark versions are explicitly marked as not directly comparable. An AI proposal is not rejected merely because it challenges the current benchmark.

## Experimental lifecycle

1. Detect an issue or opportunity.
2. Create a written proposal with expected benefit, risks, affected files, and rollback plan.
3. Work only on an `experiment/*`, `sandbox/*`, or `self-evolution/*` branch.
4. Run unit, regression, security, invariant, and benchmark checks.
5. Preserve the baseline result and candidate result, including benchmark versions.
6. Publish a reviewable pull request with evidence and a transparent explanation.
7. Wait for explicit human approval before merging or releasing to production.

## Protected project invariants

Self-evolution must not alter:
- Canonical Quran text and its source records.
- Existing stored translations or AI research records.
- Database migrations or production D1 data.
- Production deployment and Wrangler configuration.
- The requirement to keep new AI language research labeled `AI_RESEARCH_PROVISIONAL`.
- The project-only evidence boundary and prohibition on external Quran data fallback.

The AI can propose changes to evaluation policy and explain why a safeguard is overbroad. Such a proposal must be reviewed as a separate, versioned governance change; it cannot silently disable the existing safeguard in the same candidate run.

## Governance enforcement boundary

The JavaScript evaluator is an advisory validation layer, not an authorization service. It cannot authenticate a human approver or enforce GitHub permissions by itself. A caller cannot turn a candidate into an approved release by setting a boolean flag; the evaluator always returns `AWAITING_HUMAN_APPROVAL`. Actual release protection must be enforced by repository branch protection, required reviews, and deployment environment approvals. Those repository settings have not been changed by this PR.

## What v1 does and does not do

Implemented in v1:
- Shared governance functions for manual and automatic modes.
- Protected file-scope inspection.
- Versioned, additive benchmark revisions with a required rationale.
- Same-version and cross-version benchmark comparison.
- Explicit checks for sandbox branch, tests, security checks, project invariants, and a hard requirement for external human release approval.
- Regression tests covering allowed and rejected cases.

Not yet enabled:
- An autonomous model that writes its own repository patches.
- A persistent proposal queue or D1-backed benchmark history.
- Any scheduled trigger.
- Automatic PR merge, Worker deployment, or D1 writes.

The GitHub workflow runs automatically on pushes to the experimental branch and can also be started manually with either mode. It is validation-only and uses read-only repository permissions.
