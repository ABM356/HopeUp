# Blue team / SOC — alert triage

**Level: beginner.** Authorized/lab targets only.

## Objective
Read logs and alerts, classify, and decide escalation.

## Key commands / steps
```bash
# review auth logs, correlate events; use hopeup hl to spot indicators
journalctl -u ssh --no-pager | tail -50 | hopeup hl
```

## Record
Log with `script`; note results. Pipe output through `hopeup hl`.
