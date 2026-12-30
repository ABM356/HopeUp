# Lab — Linux basics

1. Make a workspace and some files:
   ```bash
   mkdir -p ~/workspace/lab01 && cd ~/workspace/lab01
   for i in 1 2 3; do echo "line $i in file $i" > file$i.txt; done
   ```
2. List with details and find the file containing "line 2":
   ```bash
   ll
   rg "line 2" .
   ```
3. Make a script executable and run it:
   ```bash
   printf '#!/usr/bin/env bash\necho "hello from HOPEUP, $(whoami)"\n' > hi.sh
   chmod +x hi.sh && ./hi.sh
   ```
4. Inspect your processes and open ports:
   ```bash
   ps aux | head
   ports
   ```

**Done when:** `hi.sh` prints your username and you found file2.txt via search.
