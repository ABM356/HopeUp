# Networking — capture & analysis

**Level: intermediate.** Authorized/lab targets only.

## Objective
Capture and read traffic to understand protocols and spot anomalies.

## Key commands / steps
```bash
sudo tcpdump -i any -c 50 -w cap.pcap
# open cap.pcap in wireshark; follow a TCP stream
```

## Record
Log with `script`; note results. Pipe output through `hopeup hl`.
