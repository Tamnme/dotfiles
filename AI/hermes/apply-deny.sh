#!/usr/bin/env bash
# Applies the Hermes approvals.deny list — port of the Claude dangerous-bash PreToolUse guard in
# AI/settings.json (rm -rf of / ~ $HOME themselves, force-push to main/master, chmod -R 777, raw-disk
# writes, mkfs). Matches Claude's scope: `rm -rf ~/some/dir` stays allowed (it still gets Hermes'
# normal recursive-delete approval prompt). Lives in a file because these rules block any terminal
# command line that contains their text.
set -euo pipefail
hermes config set approvals.deny '["*git push*--force*main*","*git push*--force*master*","*git push*-f *main*","*git push*-f *master*","*chmod -R 777*","*rm -rf /","*rm -rf / *","*rm -rf ~","*rm -rf ~/","*rm -rf ~ *","*rm -rf ~/ *","*rm -fr ~","*rm -fr ~/","*rm -rf $HOME","*rm -rf $HOME/","*rm -rf $HOME *","*rm -fr $HOME","*mkfs*","*dd if=*of=/dev/*"]'
