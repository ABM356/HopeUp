# Cheatsheet — Cloud & Container (authorized review).
## Docker
```bash
docker ps; docker images; docker inspect <id> | jq '.[0].Config.Env'   # leaked secrets?
docker run --rm -it <image> sh; docker history <image>
# misconfig: container run as root, mounted docker.sock, --privileged
find / -name "*.yml" 2>/dev/null | xargs grep -l 'password' 2>/dev/null
```
## Kubernetes
```bash
kubectl get pods -A; kubectl get secrets -A
kubectl auth can-i --list                      # your effective permissions
kubectl get pods -o yaml | grep -i 'privileged\|hostPath'
```
## Cloud metadata (SSRF target in the cloud)
```
http://169.254.169.254/latest/meta-data/        # AWS
http://metadata.google.internal/computeMetadata/v1/   # GCP (needs header)
```
## Common cloud misconfigs
Public buckets, over-permissive IAM, exposed keys in env/code, no MFA. Review only accounts you are authorized for.
