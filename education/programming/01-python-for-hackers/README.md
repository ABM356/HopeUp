# Programming — Python for hackers

**Level: beginner.** Authorized/lab targets only.

## Objective
Write small Python tools: requests, sockets, parsing.

## Key commands / steps
```bash
python3 - <<'PY'
import requests
r=requests.get('https://example.com'); print(r.status_code, len(r.text))
PY
```

## Record
Log with `script`; note results. Pipe output through `hopeup hl`.
