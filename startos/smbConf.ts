import { Share, Store } from './fileModels/store.json'
import {
  fileOwner,
  homesDir,
  smbPort,
  timeMachineDir,
  usersGroup,
} from './utils'

// A share ready to serve: where it is mounted, and whether its source accepts writes.
export type ServedShare = {
  name: string
  share: Share
  path: string
  writable: boolean
}

// Every share writes files as one Unix owner, so access is decided by Samba's
// user lists, not by Unix permissions.
const ownership = (mask: string, dirMask: string) => [
  `force user = ${fileOwner}`,
  `force group = ${fileOwner}`,
  `create mask = ${mask}`,
  `directory mask = ${dirMask}`,
]

const section = (name: string, lines: string[]) =>
  [`[${name}]`, ...lines.map((l) => `  ${l}`)].join('\n')

function shareSection({ name, share, path, writable }: ServedShare) {
  const writers = writable ? share.readWrite : []
  const users = [...new Set([...share.readWrite, ...share.readOnly])]
  return section(name, [
    `path = ${path}`,
    `valid users = ${users.join(' ')}`,
    'read only = yes',
    ...(writers.length ? [`write list = ${writers.join(' ')}`] : []),
    // Shared volumes are also used by other services, which run as other users.
    ...(share.source.type === 'shared'
      ? ownership('0666', '0777')
      : ownership('0664', '0775')),
  ])
}

export function smbConf(
  timeMachine: Store['timeMachine'],
  shares: ServedShare[],
): string {
  const sections = [
    section('global', [
      'server role = standalone server',
      'workgroup = WORKGROUP',
      'netbios name = SAMBA',
      'server string = Samba on StartOS',
      // NetBIOS and its broadcast discovery cannot cross the container bridge.
      'disable netbios = yes',
      `smb ports = ${smbPort}`,
      'server min protocol = SMB2_10',
      'server smb encrypt = desired',
      'map to guest = never',
      // Lists only the shares the signed-in user can open.
      'access based share enum = yes',
      'restrict anonymous = 2',
      'load printers = no',
      'printing = bsd',
      'printcap name = /dev/null',
      'disable spoolss = yes',
      'logging = stdout',
      'log level = 1',
      'passdb backend = tdbsam',
      'unix password sync = no',
      // Refuses password changes from clients; passwords are set only from the store.
      'check password script = /bin/false',
      'obey pam restrictions = no',
      'idmap config * : backend = tdb',
      'idmap config * : range = 3000-7999',
      // macOS interoperability (Finder metadata, resource forks, Time Machine).
      'vfs objects = catia fruit streams_xattr',
      'fruit:metadata = stream',
      'fruit:model = MacSamba',
      'fruit:posix_rename = yes',
      'fruit:veto_appledouble = no',
      'fruit:nfs_aces = no',
      'fruit:wipe_intentionally_left_blank_rfork = yes',
      'fruit:delete_empty_adfiles = yes',
    ]),
    // Each user's private share, named after the user.
    section('homes', [
      `path = ${homesDir}/%S`,
      'valid users = %S',
      'read only = no',
      'browseable = no',
      ...ownership('0664', '0775'),
    ]),
    // An empty `valid users` admits every user, so a share nobody may use is left out.
    ...shares
      .filter(({ share }) => share.readWrite.length + share.readOnly.length > 0)
      .map(shareSection),
  ]

  if (timeMachine.enabled) {
    sections.push(
      section('TimeMachine', [
        `path = ${timeMachineDir}/%U`,
        `valid users = @${usersGroup}`,
        'read only = no',
        'fruit:time machine = yes',
        ...(timeMachine.maxSizeGb
          ? [`fruit:time machine max size = ${timeMachine.maxSizeGb}G`]
          : []),
        ...ownership('0664', '0775'),
      ]),
    )
  }

  return sections.join('\n\n') + '\n'
}
