# Samba

## Documentation

- [Samba manual pages](https://www.samba.org/samba/docs/current/man-html/*) — the upstream reference for every Samba setting, including `smb.conf` and the macOS (`vfs_fruit`) module.

## What you get on StartOS

- **Shares you define.** Each one is either a new folder on Samba, or a shared volume you've granted to Samba: a folder on this server, an attached drive, or another network share that other services can use too. For each share you choose which users can read and change it, which can only read it, and everyone else can't see it.
- **A private folder for each user**, named after that user. Only that user can open it.
- **TimeMachine** — a share Macs can back up to. Each user's backups are kept separately and capped at a size you choose.

A share called **Shared** is created for you, with no one on it yet.

Everything is reached through the **File Shares** interface. It uses port **4445** rather than the usual SMB port 445, so every connection below includes the port.

## Getting set up

1. Run **Add User**, enter a username, and choose which shares the user can use, for example **Shared** with read and write access. Copy the password it shows you. Repeat for each person who should connect.
2. To share files that another service also uses, such as a media library, grant that shared volume to Samba in StartOS first. Then run **Add Share** and pick it under **Folder**.
3. Start the service.
4. Open the **File Shares** interface and note its address: the server's LAN IP, or its `.local` name. The steps below call it `ADDRESS`.

## Connecting

### macOS

1. In Finder, choose **Go → Connect to Server…**.
2. Enter `smb://ADDRESS:4445/SHARE`, using a share name, or your username for your private folder. Sign in with your Samba username and password.

Entering just `smb://ADDRESS:4445` lists every share you can open.

### Windows

Windows 11 version 24H2 or later is required, because older Windows can only connect to SMB on port 445. File Explorer's **Map network drive** dialog has no port field, so map the drive from a Terminal opened as administrator:

```
net use Z: \\ADDRESS\SHARE /TCPPORT:4445 /USER:USERNAME
```

Use the server's LAN IP for `ADDRESS`, a share name or your username for `SHARE`, and any free drive letter for `Z:`. Put a share name that contains spaces in quotes: `"\\ADDRESS\Family Photos"`.

### Linux

In your file manager, open `smb://ADDRESS:4445/SHARE`. To mount it from a terminal instead:

```
sudo mount -t cifs //ADDRESS/SHARE /mnt/share -o port=4445,username=USERNAME
```

### Time Machine

Your Mac won't find the share on its own, so point Time Machine at it from Terminal. It asks for your Samba password:

```
sudo tmutil setdestination -a -p smb://USERNAME@ADDRESS:4445/TimeMachine
```

The share then appears in **System Settings → General → Time Machine**. Run **Time Machine Settings** to change the per-user size limit or turn the share off.

## Managing users

- **Add User** creates a user, gives it access to the shares you choose, and shows its generated password.
- **Reset Password** gives a user a new password. The old one stops working.
- **Remove User** deletes a user and takes it off every share. Their private folder and Time Machine backups stay on the server, and go to any user later added with the same name.

Users can't change their password from their own computer; Windows' **Change a password** is refused. To change a user's password, run **Reset Password**.

## Managing shares

- **Add Share** creates a share and sets who can use it.
- **Share Access** changes who can use a share. Pick the share, and its current users are filled in for you to change.
- **Remove Share** stops sharing a folder. Nothing is deleted: a folder on Samba keeps its files, and they come back if you add a share with the same name. A shared volume is left as it is.

If Samba's access to a shared volume is read-only, everyone using that share can only read it.

If a shared volume goes offline, for example an unplugged drive, or you stop granting it to Samba, its share disappears and the **Shared Volumes** health check names it. Samba's other shares keep working, and the share comes back by itself when the volume does.

Every user and share change briefly restarts Samba, which drops any open connections.

## Limitations

- Network browsing doesn't find this server. Connect by address as shown above.
- File Shares is meant for your local network. Don't make it reachable from the internet.
