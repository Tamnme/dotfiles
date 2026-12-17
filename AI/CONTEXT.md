# AI deployment

[install.sh](install.sh) defines the links. [BOOTSTRAP.md](BOOTSTRAP.md)
covers submodule initialization and third-party setup. Neither file proves
which links exist on a particular machine.

## Pi ownership

Pi shares commands as prompts. The installer links individual agents, extensions
and optional skills rather than replacing their parent directories. A missing
optional source is skipped; a partial installation or dangling managed link
blocks preflight. ICM Architect is required and linked through the shared
agent skills directory. Claude Code and OMP link the whole AI skills tree.

Pi settings and TUI configuration are copied only when absent. Existing files
stay local. The installer does not manage Pi MCP configuration.

## Verify from the repository root

Run `bash AI/install.test.sh` for the [isolated installer tests](install.test.sh).
They use a temporary home and fixtures, not your live configuration.

After initializing the submodule, `bash AI/install.sh --dry-run` previews
links and conflicts against the current home. A different checkout can report
conflicts with existing links. Do not replace them just to pass a walk test.
