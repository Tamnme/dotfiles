"""Hermes plugin adapter for RTK command rewriting (dotfiles fork).

Fork of the adapter written by `rtk init -g --agent hermes` (rtk 0.51.0). Upstream rewrites by
mutating ``args["command"]`` in place and returning None — an undocumented side channel that only
works while Hermes passes the same dict object through. This version returns the documented
``{"action": "modify", "args": {...}}`` directive, which Hermes merges explicitly.
All rewrite logic stays in ``rtk rewrite``; fails open. Managed in ~/Documents/dotfiles/AI/hermes/plugins/rtk-rewrite.
"""

import shutil
import subprocess
import sys

ACCEPTED_REWRITE_RETURN_CODES = {0, 3}
EXPECTED_PASSTHROUGH_RETURN_CODES = {1, 2}
_warned = set()


def register(ctx):
    if shutil.which("rtk") is None:
        _warn("rtk binary not found in PATH; Hermes hook not registered")
        return
    ctx.register_hook("pre_tool_call", _pre_tool_call)


def _pre_tool_call(tool_name=None, args=None, **_kwargs):
    try:
        if tool_name != "terminal" or not isinstance(args, dict):
            return None
        command = args.get("command")
        if not isinstance(command, str) or not command.strip():
            return None
        try:
            result = subprocess.run(["rtk", "rewrite", command], shell=False, timeout=2,
                                    capture_output=True, text=True)
        except subprocess.TimeoutExpired:
            _warn("rtk rewrite timed out")
            return None
        if result.returncode not in ACCEPTED_REWRITE_RETURN_CODES:
            if result.returncode not in EXPECTED_PASSTHROUGH_RETURN_CODES:
                _warn(f"rtk rewrite failed with exit {result.returncode}: {result.stderr.strip()}")
            return None
        rewritten = result.stdout.strip()
        if rewritten and rewritten != command:
            return {"action": "modify", "args": {"command": rewritten}}
    except Exception as e:  # never break a tool call over a token optimisation
        _warn(str(e))
    return None


def _warn(message):
    if message not in _warned:
        _warned.add(message)
        print(f"rtk: hermes plugin warning: {message}", file=sys.stderr)
