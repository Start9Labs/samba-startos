<p align="center">
  <img src="icon.svg" alt="Samba Logo" width="21%">
</p>

# Samba on StartOS

> Everything not listed in this document should behave the same as upstream Samba.
> If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section of
> `instructions.md` for links.

[Samba](https://gitlab.com/samba-team/samba) is the open-source SMB file server. This package runs it as a standalone file server. The server owner manages users and named shares through actions, and a share can be a folder on Samba's own volume or a StartOS shared volume granted to Samba. Domain controller, printing and NetBIOS features are not used.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The image is built by this repo's `Dockerfile` from Debian stable's `samba` and `smbclient` packages, with both pinned to an exact Debian package version. There is no upstream image.

- **Architectures:** x86_64, aarch64.
- **Subcontainer:** `samba`, which runs one daemon, `smbd`, in the foreground with logs to stdout. `nmbd`, `winbindd` and `samba` (the AD DC) are not started.
- **Before `smbd` starts**, the package:
  - mounts each shared volume a share uses at `/srv/shared/<volume id>`;
  - writes `/etc/samba/smb.conf`;
  - creates the Unix accounts: the `smb` file owner, the `smbusers` group, and one account per Samba user;
  - loads each user's password into Samba's password database.

  All of this lives in the container's root filesystem and is rebuilt on every start.

## Volume and Data Layout

One package volume, `main`, mounted at `/data`. Shares can also use StartOS shared volumes, which belong to the user rather than to this package.

| Path                                 | Holds                                                                         |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `/data/store.json`                   | the package's state: users and their passwords, shares, Time Machine settings |
| `/data/shares/folders/<share name>/` | each share that is a folder on Samba                                          |
| `/data/shares/homes/<user>/`         | each user's private share                                                     |
| `/data/timemachine/<user>/`          | each user's Time Machine backups                                              |
| `/srv/shared/<volume id>/`           | a granted shared volume used by a share (container filesystem, not `main`)    |

Samba writes every file as Unix uid/gid 1000 (`smb`), whichever Samba user is connected. Access control is Samba's `valid users` and `write list`, not Unix permissions. Files Samba creates on a shared volume are mode `0666` (directories `0777`), so other services using the volume as a different user can still change them. macOS metadata and resource forks are stored as extended attributes (`streams_xattr`). Samba's password database (`/var/lib/samba/private/passdb.tdb`) is not on the volume.

## File Models

Two files, both owned by the package.

- **`store.json`** (JSON, `/data/store.json`).
  - **Seeded** at install with no users and one share, `Shared`, a folder on Samba that nobody has access to yet.
  - **`users`** maps each username to its password. Written only by **Add User**, **Reset Password** and **Remove User**.
  - **`shares`** maps each share name to its source (`local`, or `shared` with a `volumeId`) and its `readWrite` and `readOnly` user lists. Written by the share actions, and by **Add User** and **Remove User** when they change a user's access.
  - **`timeMachine`** (`enabled`, `maxSizeGb`, default on with 500 GB). Written only by **Time Machine Settings**.
  - Any change to the file restarts the daemon, so a hand edit takes effect on the next start. A malformed field falls back to its default, and a username in a share's list that is no longer a user is ignored.
- **`/etc/samba/smb.conf`** (INI, in the container, not on the volume). Regenerated from `store.json` and the current shared-volume grants on every start. A hand edit inside the container is lost at the next start.

## Dependencies

None. Shared volumes are granted by the user in StartOS, not declared as dependencies. Using them requires StartOS 0.4.3 or later.

## Network Access and Interfaces

One interface.

| ID    | Type  | Internal port | Preferred external port | Protocol                                          |
| ----- | ----- | ------------- | ----------------------- | ------------------------------------------------- |
| `smb` | `api` | 445           | 4445                    | SMB 2.1 and later over raw TCP, shown as `smb://` |

- **Port.** StartOS reserves external ports below 1024 for itself, so the LAN address is port 4445, not 445. Every client must name the port, and Windows can do that only from 11 24H2 on (`net use … /TCPPORT:4445`).
- **Protocol.** SMB1 is refused. Encryption is negotiated when the client supports it (`server smb encrypt = desired`).
- **Access.** Guest and anonymous access are refused. A user's share list shows only the shares they can open (`access based share enum = yes`).
- **Passwords.** Password changes from a client (Windows' Change a password, `smbpasswd -r`) are refused with `NT_STATUS_PASSWORD_RESTRICTION` (`check password script = /bin/false`), since passwords are set only by the actions.

## Installation and First-Run Flow

Nothing runs at install except seeding `store.json`. A critical task asks for **Add User**, and the service can't start until at least one user exists. There is no admin account and no web UI. To share an existing shared volume, the user first grants it to Samba in StartOS, then runs **Add Share**.

## Actions

Every action can run whether the service is running or stopped. Each one changes `store.json`, which restarts a running `smbd` and briefly drops open connections. Where an action takes two user or share lists, a name chosen in both gets read and write access.

- **Add User** — run once per person.
  - It creates the user, adds it to the shares chosen in the form, and returns the generated password.
  - The password is stored in `store.json` and can be read again only by resetting it.
  - A name that is reserved, or already used by a user or a share, is rejected without changing anything. Users and shares share one namespace because each user's private share is named after them.
- **Reset Password** — run when a password is lost or must be revoked. It replaces the stored password and returns the new one, and the old password stops working once `smbd` restarts. Each run gives a new password.
- **Remove User** — revokes access and takes the user off every share. The user's private folder and Time Machine directory are not deleted, and a user added later with the same name gets that data.
- **Add Share** — creates a share, either a new folder on Samba or a granted shared volume, and sets who can use it.
  - A shared volume can back only one share.
  - When Samba's grant on a volume is read-only, the form rejects read-and-write users.
  - A share with no users is not served at all, since an empty `valid users` would admit everyone.
- **Share Access** — changes one share's user lists. The form is a choice of share, and each share's lists are pre-filled with its current users, so picking a share shows its access as it stands. The lists submitted replace the old ones.
- **Remove Share** — stops serving a share and deletes nothing.
  - A Samba folder's files stay in `/data/shares/folders/<name>/`, and a new share with the same name picks them up again.
  - A shared volume is left untouched.
- **Time Machine Settings** — turns the `TimeMachine` share on or off and sets the per-user cap (`fruit:time machine max size`). Turning the share off keeps existing backups on disk. An empty cap means no limit, so backups can fill the data disk.

## Tasks

- **Add User**, `critical`. Raised while `store.json` holds no users: at install, and again if every user is removed. Running **Add User** clears it. While it is raised the service can't start.

## Health Checks

- **`smbd`, File Sharing** — reports ready once `smbd` is listening on port 445 inside the container.
  - A failure right after a start or an action is the restart in progress. If it persists, read the service logs.
  - A failed `smbpasswd` or `useradd` during startup stops the service before `smbd` runs, and the error is in the logs.
  - The check doesn't test logins: a running check with failed sign-ins means a wrong password or a mistyped port, not a broken server.
- **`shared-volumes`, Shared Volumes** — fails, naming the shares, when a share's shared volume could not be mounted at the last start: it is offline, or no longer granted to Samba. Those shares are left out of `smb.conf` while every other share keeps working.
  - Samba restarts by itself when a grant changes or a volume's availability changes, and the check recovers once the volume mounts.
  - A volume restored from backup gets a new ID, so its share stays offline until it is removed and added again against the restored volume.

## Backups and Restore

The `main` volume is backed up whole (`ofVolumes`). That covers `store.json`, the Samba-folder shares, the private folders and the Time Machine backups, so a backup can be as large as the data on them. Shared volumes are not part of Samba's backup: StartOS backs them up as items of their own.

After a restore:

- Users, passwords and shares are as they were at backup time, and the password database and `smb.conf` are rebuilt on the first start.
- A share on a shared volume points at the volume's old ID. It reports offline until the user grants the volume (or its restored copy) to Samba again and re-creates the share with **Remove Share** and **Add Share**.

## Limitations and Differences

1. **Port 4445, not 445.** Clients that can't name an SMB port can't connect: File Explorer's **Map network drive** dialog, and Windows older than 11 24H2.
2. **No network discovery.** NetBIOS, WS-Discovery and mDNS/Bonjour advertising are off, because multicast doesn't cross the container bridge. Clients connect by address, and Macs add the Time Machine destination with `tmutil`.
3. **A share is a whole folder or a whole shared volume.** Subfolders of a shared volume can't be shared on their own, and a share can't be renamed, only removed and added again.
4. **All files have one Unix owner.** Per-user Unix ownership and ACLs are not kept. Permission is per share: read and write, read-only, or none. On a shared volume, files another service created with restrictive permissions may be read-only to Samba.
5. **No domain features.** Standalone server only: no AD domain controller, domain membership or printer sharing.
6. **Users can't change their own passwords.** Only the server owner sets them, through **Add User** and **Reset Password**, and can read them again by resetting.
7. **Log noise.** `sys_path_to_bdev() failed for path [.]!` appears on each connection. It comes from Samba's quota lookup on the container filesystem and is harmless.

---

## Quick Reference for AI Consumers

```yaml
package_id: samba
image: built from Dockerfile (Debian stable samba)
architectures: [x86_64, aarch64]
subcontainers: [samba]
volumes:
  main: /data
file_models:
  - /data/store.json
  - /etc/samba/smb.conf (generated in the container each start)
startos_managed_env_vars: []
dependencies: none
interfaces:
  smb: { type: api, port: 445 }
actions:
  - add-user
  - reset-password
  - remove-user
  - add-share
  - share-access
  - remove-share
  - time-machine
tasks:
  - { action: add-user, severity: critical }
health_checks:
  - smbd
  - shared-volumes
```
