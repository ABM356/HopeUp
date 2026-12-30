# Lab — SOC alert triage

Read signals, decide what matters.

## Your tasks
1. Pull recent auth events: `journalctl -u ssh --no-pager | tail -50 | hopeup hl`.
2. Identify failed vs successful logins and source IPs.
3. Decide: benign, suspicious, or escalate — and why.
4. Write a 3-line triage note as if handing off to L2.

## Tips
- Pipe any tool output through `hopeup hl` to highlight findings.
- Ask the AI pane for help: `hopeup ai-pane` then type your question.
- Only run these against lab targets or systems you are authorized to test.
