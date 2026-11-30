# dotfiles
My MacOS initial setup and dotfiles configuration

### Requirements:
1. [Install Nix](https://zero-to-nix.com/start/install/)
```bash
curl --proto '=https' --tlsv1.2 -sSf -L https://install.determinate.systems/nix | sh -s -- install macos
```
2. [Install Nix darwin](https://github.com/LnL7/nix-darwin)
Enter `dotfiles` folder
```
cd dotfiles
```
- Install
```bash
# The configuration now auto-detects your hostname and user.
# The --impure flag is required for environment variable detection.
nix run nix-darwin -- switch --flake . --impure
```

### How to
> Recent nix-darwin requires root for activation. Use `sudo -E` to preserve env vars (`HOSTNAME`, `USER`).

- Rebuild / Switch
```bash
HOSTNAME=$(hostname -s) sudo -E darwin-rebuild switch --flake . --impure
```
- For new machines (auto-detect hostname, before darwin-rebuild installed)
```bash
HOSTNAME=$(hostname -s) sudo -E nix run nix-darwin -- switch --flake . --impure
```
- Manual Override (if auto-detect fails or for specific host)
```bash
sudo -E darwin-rebuild switch --flake .#MT --impure
```

### Note on Dynamic Configuration
The `flake.nix` now uses:
- `HOSTNAME` environment variable for the machine name (falls back to `MT`).
- `SUDO_USER` or `USER` environment variable for the primary user (falls back to `tamnm`).
Use the `--impure` flag with `nix` commands to enable this detection.

### Repo Layout
- `flake.nix` — inputs, host wiring
- `modules/system.nix` — nix settings, fonts, shells, stateVersion
- `modules/packages.nix` — system Nix packages (`environment.systemPackages`)
- `modules/homebrew-base.nix` — shared taps, brews, casks (all machines)
- `hosts/<hostname>.nix` — per-machine overrides (extra brews/casks). Falls back to `hosts/default.nix` if no match.

### Adding a new machine
1. Clone repo, install Nix + nix-darwin (see Requirements above).
2. (Optional) Create `hosts/$(hostname -s).nix` with machine-specific extras, e.g.:
   ```nix
   { ... }:
   {
     homebrew.brews = [ "extra-tool" ];
     homebrew.casks = [ "work-only-app" ];
   }
   ```
3. Run:
   ```bash
   HOSTNAME=$(hostname -s) darwin-rebuild switch --flake . --impure
   ```
4. AI harnesses (Claude Code, Pi, Antigravity, etc.): run `AI/install.sh` (symlinks authored config into `~/.claude/*` and `~/.pi/agent/*`), then feed `AI/BOOTSTRAP.md` to your agent to install third-party packages/skills/MCPs for your harness, and `/login`. Not synced: credentials (`auth.json`), `models.json`, `settings.local.json`, `trust.json`, history, sessions, memory. On Linux, `AI/install.sh --agy-only` also links Antigravity plugins into `~/.gemini/config/plugins/` without network Claude plugin installs.

### Fish Shell Setup
After `darwin-rebuild switch` installs fish via Homebrew, finish the per-user setup:

1. Add fish to `/etc/shells` and set as default
```bash
echo /opt/homebrew/bin/fish | sudo tee -a /etc/shells
chsh -s /opt/homebrew/bin/fish
```

2. Install Fisher (plugin manager)
```fish
curl -sL https://raw.githubusercontent.com/jorgebucaran/fisher/main/functions/fisher.fish | source && fisher install jorgebucaran/fisher
```

3. Install plugins from `configs/fish/fish_plugins`
```fish
fisher update
```
Plugins installed:
- `jorgebucaran/fisher` — plugin manager
- `jethrokuan/z` — frecency directory jump (`z <dir>`)
- `patrickf1/fzf.fish` — fzf bindings (history, files, git status, processes)
- `h-matsuo/fish-color-scheme-switcher` — `scheme` command
- `plttn/fish-eza` — eza wrappers (`l`, `la`, `lc`, …)
- `oh-my-fish/plugin-brew` - integrate Homebrew paths into shell

4. Set color scheme (Catppuccin)
```fish
scheme set catppuccin
```

5. Link configs into `~/.config/fish/`
```bash
mkdir -p ~/.config/fish
ln -sf "$PWD/configs/config.fish" ~/.config/fish/config.fish
mkdir -p ~/.config/fish/functions ~/.config/fish/completions
for f in "$PWD"/configs/fish/functions/*.fish; do
  ln -sf "$f" ~/.config/fish/functions/$(basename "$f")
done
for f in "$PWD"/configs/fish/completions/*.fish; do
  ln -sf "$f" ~/.config/fish/completions/$(basename "$f")
done
```

#### Log viewing (hl + kubectl + stern)
Wrappers around [`hl`](https://github.com/pamburus/hl) for colored JSON/logfmt logs.
Optional dep: `stern` (`brew install stern`) — only `slog` needs it.

| Function | What it does |
|----------|--------------|
| `klog POD [-n NS] [-f] [-c CON] [-s SINCE] [-p]` | `kubectl logs` piped through `hl`. Pager when not `-f`. Defaults `--since=10m`. |
| `klogp [-n NS] [-f]` | fzf pod picker, then `klog`. |
| `klogl SELECTOR [-n NS] [-f] [-s SINCE]` | `kubectl logs -l SELECTOR --all-containers` through `hl`. |
| `slog PATTERN [-n NS] [-t N]` | `stern PATTERN --output=json` through `hl`. Always follows. Tail default 50. |
| `logv [FILE...]` | Read files or stdin through `hl`. Pager when TTY. |

All five accept `-- HL_ARGS...` to forward extra flags to `hl` (e.g.
`klog mypod -f -- -l error`).

#### Fish keybindings
| Key | Action |
|-----|--------|
| `Ctrl+E` | `fzf_edit` — pick file in cwd with fzf, open in `$EDITOR` (nvim). Requires `fd`, `bat`, `fzf` (`brew install fd bat fzf`). |

### Ghostty Setup
Symlink the Ghostty config so this repo is the source of truth:
```bash
GHOSTTY_DIR="$HOME/Library/Application Support/com.mitchellh.ghostty"
mkdir -p "$GHOSTTY_DIR"
ln -sf "$PWD/configs/config.ghostty" "$GHOSTTY_DIR/config.ghostty"
```
Reload Ghostty (`⌘ + Shift + ,`) to pick up changes.

### Linux (Omarchy)
`brew install fish zellij`, then link fish as in Fish Shell Setup step 5 (plus `configs/fish/fish_plugins`) and run Fisher steps 2–3. `chsh` needs `/home/linuxbrew/.linuxbrew/bin/fish` in `/etc/shells`.
```bash
ln -sfn "$PWD/configs/zed.settings.json" ~/.config/zed/settings.json
ln -sfn "$PWD/configs/zed.keymap.json" ~/.config/zed/keymap.json
# Omarchy owns ~/.config/ghostty/config (theme, font); layer ours on top:
echo 'config-file = ~/Documents/dotfiles/configs/linux.ghostty' >> ~/.config/ghostty/config
```

### Zellij Setup
Symlink the Zellij config so this repo is the source of truth:
```bash
mkdir -p ~/.config/zellij
ln -sf "$PWD/configs/zellij.config.kdl" ~/.config/zellij/config.kdl
```
Restart Zellij or detach all sessions for changes to apply.

### Neovim Setup
```bash
mkdir -p ~/.config/nvim
ln -sf "$PWD/configs/nvim.init.lua" ~/.config/nvim/init.lua
```
Sets `clipboard=unnamedplus` — visual-select then `y` puts text in macOS clipboard (Cmd+V elsewhere).

### Common Errors
1. Unknown command: brew bundle
```bash
nix flake update
```
2. If `nix` is not found after installation:
Step 1: Restart your terminal
Step 2: Reinstall Nix if the issue persists

3. `cannot connect to socket at '/nix/var/nix/daemon-socket/socket': Connection refused`
run this command
```
sudo launchctl bootstrap system /Library/LaunchDaemons/systems.determinate.nix-daemon.plist
```
