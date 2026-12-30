# HOPEUP education layer

A structured, hands-on curriculum that ships with the OS. Each track is a folder of
modules; each module is lab-based and maps to real HOPEUP tools. This is the content
spine — a learn-to-earn / certification *platform* (accounts, payments, credentials,
social) would be a separate web app, not an OS feature.

## Tracks
1. **foundations/**  — Linux, networking, CLI, scripting (bash/python), git.
2. **web-security/** — OWASP Top 10, Burp, recon, bug-bounty methodology.
3. **network-pentest/** — scanning, enumeration, pivoting, AD basics (lab AD).
4. **wireless/**    — 802.11 security, WPA handshakes, defenses (your own AP only).
5. **malware-analysis/** — static/dynamic analysis, YARA, memory forensics.
6. **red-team/**    — engagement lifecycle, OPSEC, reporting, purple-teaming.
7. **coding/**      — Python, Go, Rust, web dev — build your own tools.

## Module format (every module folder has)
- `README.md`   — objectives, prerequisites, est. time.
- `lab.md`      — step-by-step exercise against a *provided lab target*.
- `checks.yaml` — machine-checkable completion criteria (feeds future progress tracking).
- `solution/`   — reference solution (hidden/locked in a real deployment).

See `foundations/01-linux-basics/` for the template.

## Progress & "earning"
`checks.yaml` across modules is the hook for:
- a local progress tracker (CLI: `hopeup learn status`),
- later, issuing signed completion certificates,
- later, a platform that turns verified skills into portfolio/credentials.

Keep the OS layer free and offline; monetization/credentialing lives in the platform app.
