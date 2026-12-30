# HOPEUP workbench image — Kali rolling base + curated tooling + theming.
# Build:  docker build -t hopeup:latest -f docker/Dockerfile .
# Context is the repo root so we can COPY config/ and packages/.

FROM kalilinux/kali-rolling:latest

LABEL org.opencontainers.image.title="HOPEUP" \
      org.opencontainers.image.description="Kali-derived security & learning workbench" \
      org.opencontainers.image.source="https://github.com/your-org/hopeup"

ENV DEBIAN_FRONTEND=noninteractive \
    LANG=C.UTF-8 \
    TERM=xterm-256color

# --- Base refresh + core utilities -----------------------------------------
RUN apt-get update && apt-get -y upgrade && \
    apt-get install -y --no-install-recommends \
        kali-archive-keyring ca-certificates curl wget git gnupg \
        zsh sudo locales tmux vim nano jq unzip build-essential \
        python3 python3-pip python3-venv pipx && \
    rm -rf /var/lib/apt/lists/*

# --- HOPEUP toolsets (driven by package lists) ------------------------------
# Lists are plain text, one package per line, '#' comments allowed.
COPY packages/ /opt/hopeup/packages/
RUN apt-get update && \
    for list in core wireless network web exploitation forensics malware-analysis office purple-team code-review; do \
        echo ">> installing $list"; \
        grep -vE '^\s*(#|$)' /opt/hopeup/packages/$list.list | xargs -r apt-get install -y --no-install-recommends; \
    done && \
    rm -rf /var/lib/apt/lists/*

# --- Terminal theming: Oh My Zsh + Powerlevel10k ----------------------------
RUN git clone --depth=1 https://github.com/ohmyzsh/ohmyzsh.git /opt/ohmyzsh && \
    git clone --depth=1 https://github.com/romkatv/powerlevel10k.git /opt/ohmyzsh/custom/themes/powerlevel10k && \
    git clone --depth=1 https://github.com/zsh-users/zsh-autosuggestions /opt/ohmyzsh/custom/plugins/zsh-autosuggestions && \
    git clone --depth=1 https://github.com/zsh-users/zsh-syntax-highlighting /opt/ohmyzsh/custom/plugins/zsh-syntax-highlighting

# --- Non-root operator account ----------------------------------------------
RUN useradd -m -s /usr/bin/zsh -G sudo operator && \
    echo 'operator ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/operator && \
    cp -r /opt/ohmyzsh /home/operator/.oh-my-zsh

COPY config/zshrc        /home/operator/.zshrc
COPY config/p10k.zsh     /home/operator/.p10k.zsh
COPY config/motd         /etc/motd
COPY branding/           /opt/hopeup/branding/
COPY education/          /opt/hopeup/education/
COPY engagements/        /opt/hopeup/engagements/
COPY ai/                 /opt/hopeup/ai/
COPY bin/hopeup              /usr/local/bin/hopeup
COPY bin/hopeup-learn-check  /usr/local/bin/hopeup-learn-check
COPY bin/hopeup-scan         /usr/local/bin/hopeup-scan
COPY bin/hopeup-filescan     /usr/local/bin/hopeup-filescan
RUN chmod +x /usr/local/bin/hopeup /usr/local/bin/hopeup-learn-check /usr/local/bin/hopeup-scan /usr/local/bin/hopeup-filescan && \
    echo 'export HOPEUP_ROOT=/opt/hopeup' >> /home/operator/.zshrc && \
    chown -R operator:operator /home/operator

# --- Python-based tooling via pipx (isolated) -------------------------------
USER operator
WORKDIR /home/operator
RUN pipx ensurepath || true && \
    pipx install semgrep || true && \
    pipx install bandit || true

# MOTD on interactive shells
RUN echo '[ -n "$PS1" ] && cat /etc/motd' >> /home/operator/.zshrc

CMD ["/usr/bin/zsh"]
