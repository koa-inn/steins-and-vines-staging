---
title: CI end-to-end job cannot reach staging (Cloudflare Access secrets missing)
status: pending
created: 2026-11-28
area: CI
priority: low
---

## What

The `test-e2e` job in the "Tests" workflow runs 37 Playwright tests against
`https://staging.steinsandvines.ca`. Staging is behind Cloudflare Access and the job expects the repo
secrets `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`; both are empty (seen in run 43505372012 on
`07cc9272`, 2026-11-13). The browser only sees the Access login page, so checkout, homepage, products
and static-pages specs all fail with "element(s) not found".

The job has failed since at least 2026-09-23. It was hidden for about 60 runs because it is skipped
when the middleware job fails (lint, then `npm audit`); both of those are now fixed, so e2e is the only
red job. It has not been part of any release decision; the owner released `prod-20261128-1` with it red.

## Fix

1. Owner: Cloudflare Zero Trust -> Access -> Service Auth -> create a service token; add a Service Auth
   policy for it on the staging application; add the ID and secret as the two secrets on the staging
   GitHub repo.
2. Re-run the workflow. Expect stale specs after two months without a run; update them (existing tests
   may only be changed with the owner's permission).
