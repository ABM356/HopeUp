# Cheatsheet — Reporting (turn findings into value). 
> A pentest is only as good as its report. Write for two readers: executives and engineers.
## Structure
1. **Executive summary** — plain-English risk, business impact, 3–5 key findings.
2. **Scope & methodology** — what/when, standards (OWASP WSTG, PTES), authorization ref.
3. **Findings** — one per issue, ranked by severity.
4. **Remediation roadmap** — prioritised fixes.
5. **Appendices** — raw evidence, tool output.
## Each finding =
- **Title** + **Severity** (CVSS 3.1 vector) + affected asset
- **Description** — what the flaw is
- **Impact** — what an attacker achieves
- **Steps to reproduce** — numbered, copy-paste commands + screenshots (so the client can verify)
- **Remediation** — concrete fix + reference
## Severity with CVSS
```
Critical 9.0–10  High 7.0–8.9  Medium 4.0–6.9  Low 0.1–3.9
```
Calculator: https://www.first.org/cvss/calculator/3.1
## Evidence hygiene
Timestamp every screenshot, keep the request/response, store in `loot/`, redact real secrets in the deliverable.
Generate a PDF: `hopeup` report tooling (engagements/report/build-report.sh).
