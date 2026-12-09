// The port smbd listens on inside the container. StartOS reserves external
// ports below 1024 for itself, so the interface asks for `smbExternalPort` on
// the LAN instead of 445.
export const smbPort = 445
export const smbExternalPort = 4445

// Where the shares live on the `main` volume (mounted at /data).
export const dataMount = '/data'
export const localSharesDir = `${dataMount}/shares/folders`
export const homesDir = `${dataMount}/shares/homes`
export const timeMachineDir = `${dataMount}/timemachine`

// Shared volumes mount on the container's own filesystem, never inside a volume.
export const sharedVolumeMount = (volumeId: string) => `/srv/shared/${volumeId}`

// SMB share names: letters, digits, spaces, hyphens, underscores.
export const shareNamePattern = '^[A-Za-z0-9][A-Za-z0-9 _-]{0,31}$'

// The Unix account every share forces file ownership to, so files written by
// any Samba user are readable by every other user who can reach the share.
export const fileOwner = 'smb'
export const fileOwnerId = 1000
export const usersGroup = 'smbusers'

// Names a Samba user or share may not take (compared case-insensitively):
// system accounts in the image, Samba's own section names, the file owner.
export const reservedNames = [
  'root',
  'daemon',
  'bin',
  'sys',
  'sync',
  'games',
  'man',
  'lp',
  'mail',
  'news',
  'uucp',
  'proxy',
  'www-data',
  'backup',
  'list',
  'irc',
  '_apt',
  'nobody',
  'systemd-network',
  'messagebus',
  fileOwner,
  usersGroup,
  'timemachine',
  'homes',
  'ipc$',
  'global',
  'printers',
]

// Users and shares share one namespace: each user's private share is named after them.
export const nameTaken = (
  name: string,
  users: Record<string, unknown>,
  shares: Record<string, unknown>,
) =>
  [...reservedNames, ...Object.keys(users), ...Object.keys(shares)].some(
    (n) => n.toLowerCase() === name.toLowerCase(),
  )
