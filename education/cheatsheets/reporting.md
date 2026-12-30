# Cheatsheet — Logging & reporting

## Log every command of a session (so nothing is lost)
```bash
script -q ~/workspace/.current-engagement/session-$(date +%H%M).log
# ...do your work... then: exit
```
## Timestamp your terminal (add to ~/.zshrc)
```bash
export PROMPT_EOL_MARK=''
# p10k already shows command time; or: export PS4='+ $(date "+%T") '
```
## Capture evidence
```bash
# screenshot (X11): scrot ~/workspace/.current-engagement/evidence/finding-001.png
# or just save command output next to the finding
```
## Build the client PDF
```bash
hopeup report build
```
