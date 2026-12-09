# Samba for StartOS: Debian stable's samba package, with smbclient for the
# health check. Both pins move together; see UPDATING.md.
FROM debian:trixie-20261104-slim

ARG SAMBA_VERSION=2:4.22.11+dfsg-0+deb13u1

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      samba=${SAMBA_VERSION} \
      smbclient=${SAMBA_VERSION} \
 && rm -rf /var/lib/apt/lists/* \
 && rm -f /etc/samba/smb.conf
