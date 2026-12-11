# Updating the upstream version

Upstream is Debian stable's `samba` package, installed by the [`Dockerfile`](Dockerfile). There is no upstream image. Two pins move together: the Debian base image tag and the exact `samba`/`smbclient` package version.

## Determining the upstream version

The newest Debian package version, security updates included:

```sh
docker run --rm debian:trixie-slim sh -c \
  'apt-get update -qq >/dev/null && apt-cache policy samba | sed -n 2,3p'
```

The newest dated base tag:

```sh
curl -s "https://hub.docker.com/v2/repositories/library/debian/tags?page_size=100&name=trixie-" \
  | jq -r '.results[].name' | grep -E '^trixie-[0-9]{8}-slim$' | sort | tail -1
```

Bump the pins when APT can no longer install the pinned version. This includes exact-version dependency conflicts when a newer Debian security revision becomes the candidate and the old version is still listed.

## Applying the bump

1. In the `Dockerfile`, set `FROM debian:trixie-<YYYYMMDD>-slim` and `ARG SAMBA_VERSION=<epoch:version>` (for example `2:4.22.12+dfsg-0+deb13u1`).
2. In `startos/versions/current.ts`, set the version to the upstream Samba release (`4.22.12` from that example), with the downstream revision reset to `:0`. A Debian-only rebuild of the same upstream (`deb13u1` → `deb13u2`) keeps the upstream number and bumps the revision instead.
3. A move to a new Debian stable release changes the Samba branch. Read Samba's release notes for `smb.conf` defaults removed or renamed since the old branch, and check `startos/smbConf.ts` against `testparm -s` in the new image.
