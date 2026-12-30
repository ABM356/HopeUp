# HOPEUP terminal

A colorful, split, AI-assisted workbench — customized for security work.

## Launch
```bash
hopeup term        # split: shell + live AI assist pane + tools strip (tmux)
hopeup menu        # the colorful dashboard / tool index
hopeup ai-pane     # just the AI assistant (ask for commands, scripts, code review)
hopeup boot        # animated neon intro
```

## AI assist pane
Talks to your **local** Ollama (any model — set `HOPEUP_MODEL`). Ask in plain English:
- "how do I enumerate SMB shares on 10.0.0.5?"  → gets the exact commands
- `code ./exploit.py`  → line-level security review
Nothing leaves your machine.

## Colors, zoom, background (kitty)
Link the config once: `ln -s ~/hopeup/config/terminal/kitty.conf ~/.config/kitty/kitty.conf`
- **Zoom:** `Ctrl +` / `Ctrl -` / `Ctrl 0`
- **Opacity (see-through):** `Ctrl+Shift+a` then `m`/`l`/`d`
- **Splits:** `Ctrl+Shift+\` (vertical), `Ctrl+Shift+-` (horizontal); `F2` opens an AI split
- **Themes:** `F5` cycles, or `hopeup theme <name|next|list>`
  (neon-green · cyber-purple · matrix · blood-red · ocean)
- Set a wallpaper: uncomment `background_image` in kitty.conf.

## Install any open-source tool
```bash
hopeup install https://github.com/owner/tool      # clone + auto-build + link
hopeup install pip:some-tool                       # pip / pipx
hopeup install go:github.com/owner/tool/cmd/tool   # go install
hopeup install apt:some-package                    # apt
hopeup tools installed                             # list what you added
```
Entry points are linked into `~/.local/bin`, so the new tool just works in the terminal.
