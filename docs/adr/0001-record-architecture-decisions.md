# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

HomePulse is a bachelor's thesis built over five months, partly with AI coding assistants. Decisions made in November must still be explainable in April, both in the written thesis and at the defence. Decisions that live only in chat history or in someone's head are lost.

## Decision drivers

- Every decision must be defensible in the thesis, with alternatives.
- AI assistants (Claude Code) must read the same rationale a human does, so they do not undo decisions.
- Low overhead: writing a record must take minutes, not hours.

## Considered options

1. Architecture Decision Records in the repository (Markdown, MADR-style)
2. A wiki or external document (Notion, Google Docs, Claude Docs)
3. No formal records; explain decisions in the thesis text only

## Decision

Option 1. ADRs live next to the code in `docs/adr/`, are reviewed in pull requests like code, and are read by Claude Code through `CLAUDE.md`. Each one can be cited directly in the thesis chapter on design.

## Comparison

| Driver | ADRs in repo | External wiki/doc | Thesis text only |
| --- | --- | --- | --- |
| Defensible with alternatives | Yes, by template | Possible, no structure | Yes, but written months later |
| Visible to AI assistants | Yes, in the repo | No, unless pasted | No |
| Versioned with the code | Yes (git) | No | No |
| Overhead | Low | Low | None now, high later |

## Consequences

- **Positive:** a decision log the thesis can cite; reviewers see the reasoning in the repository; AI assistants keep decisions consistent.
- **Negative:** small discipline cost. A record must be written whenever a decision is architectural.
- **Follow-ups:** `CLAUDE.md` requires a new ADR for new dependencies, services and contract changes.
