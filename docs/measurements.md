# Measurements

Numbers recorded at each checkpoint gate, for the evaluation chapter. Record the date, commit, machine, power source and runtime version.

## C1: workspace and quality gates

- **Date:** 2026-12-21, commit `11054ef`
- **Machine:** MacBook Pro (Mac16,8), 24 GB, on battery
- **Runtime:** Node.js 26.15.1 in the dev container, Colima VM with 4 CPU and 6 GiB

| Measure | Result | Budget |
| --- | --- | --- |
| `pnpm check`, warm | 2.3 to 2.4 s | under 30 s |
| `pre-commit` hook | 0.7 s | under 10 s |
| Format check / lint / architecture / typecheck / tests | 0.22 / 0.12 / 0.17 / 0.20 / 1.42 s | none |
| Image build with `--no-cache`, base image already pulled | 11.6 s | none |
| Install into empty volumes | 1.6 s | none |
| CI, `ubuntu-24.04`, on push (commit `f07ae76`) | 23 s from trigger to finish, job 18 s | under 2 min |
