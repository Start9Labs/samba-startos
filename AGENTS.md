# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Check every `smb.conf` change with `testparm -s` in the built image**, with the generated file mounted at `/etc/samba/smb.conf`. `smbd` ignores an unknown or misspelled parameter with only a log line, and starts without that setting.
- **Keep `force user`/`force group` on each share, never in `[global]`.** Set globally, they make `[homes]` resolve to the `smb` account, and every user sees a share named `smb` instead of their own.
- **Change a share's user lists with `storeJson.write`, never `merge`.** `merge` unions arrays, so it can add a user to a list but never take one off.
- **Never `chown -R` the share roots in `main.ts`.** A share can hold terabytes, and the walk would run on every start.
