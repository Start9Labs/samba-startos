import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { ServedShare, smbConf } from './smbConf'
import {
  dataMount,
  fileOwner,
  fileOwnerId,
  homesDir,
  localSharesDir,
  sharedVolumeMount,
  smbPort,
  timeMachineDir,
  usersGroup,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  // Restart whenever users, shares or Time Machine settings change, or a shared
  // volume granted to Samba is added, revoked, or changes availability.
  const store = await storeJson.read().const(effects)
  if (!store) throw new Error(i18n('store.json is missing'))
  const grants = await sdk.getSharedVolumes(effects).const()
  const usernames = Object.keys(store.users).sort()

  const samba = await sdk.SubContainer.of(
    effects,
    { imageId: 'samba' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes.main,
      subpath: null,
      mountpoint: dataMount,
      readonly: false,
    }),
    'samba',
  )

  const served: ServedShare[] = []
  const unavailable: string[] = []
  for (const [name, share] of Object.entries(store.shares)) {
    const access = {
      ...share,
      readWrite: share.readWrite.filter((u) => u in store.users),
      readOnly: share.readOnly.filter((u) => u in store.users),
    }
    if (share.source.type === 'local') {
      served.push({
        name,
        share: access,
        path: `${localSharesDir}/${name}`,
        writable: true,
      })
      continue
    }
    const { volumeId } = share.source
    const grant = grants.find((g) => g.id === volumeId)
    const outcome =
      grant &&
      (await samba.tryMountSharedVolume({
        id: volumeId,
        mountpoint: sharedVolumeMount(volumeId),
        subpath: null,
        readonly: grant.readonly,
      }))
    if (grant && outcome?.kind === 'mounted') {
      served.push({
        name,
        share: access,
        path: sharedVolumeMount(volumeId),
        writable: !grant.readonly,
      })
    } else {
      unavailable.push(name)
    }
  }

  await samba.writeFile(
    '/etc/samba/smb.conf',
    smbConf(store.timeMachine, served),
  )

  // Unix accounts live in the container's root filesystem, which is rebuilt
  // on every start, so they are recreated from the store each time.
  await samba.execFail(['groupadd', '-g', String(fileOwnerId), fileOwner])
  await samba.execFail([
    'useradd',
    '-M',
    '-N',
    '-u',
    String(fileOwnerId),
    '-g',
    fileOwner,
    '-s',
    '/usr/sbin/nologin',
    '-d',
    '/nonexistent',
    fileOwner,
  ])
  await samba.execFail(['groupadd', usersGroup])

  const dirs = [
    homesDir,
    timeMachineDir,
    ...served
      .filter(({ share }) => share.source.type === 'local')
      .map(({ path }) => path),
  ]
  for (const user of usernames) {
    await samba.execFail([
      'useradd',
      '-M',
      '-N',
      '-g',
      usersGroup,
      '-s',
      '/usr/sbin/nologin',
      '-d',
      '/nonexistent',
      user,
    ])
    const password = store.users[user]
    await samba.execFail(['smbpasswd', '-a', '-s', user], {
      input: `${password}\n${password}\n`,
    })
    dirs.push(`${homesDir}/${user}`, `${timeMachineDir}/${user}`)
  }

  // Create the folders on Samba's own volume; set ownership on their roots only,
  // never recursively, since a share can hold a very large tree.
  await samba.execFail(['mkdir', '-p', ...dirs])
  await samba.execFail([
    'chown',
    `${fileOwner}:${fileOwner}`,
    `${dataMount}/shares`,
    ...dirs,
  ])

  return sdk.Daemons.of(effects)
    .addDaemon('smbd', {
      subcontainer: samba,
      exec: {
        command: [
          'smbd',
          '--foreground',
          '--no-process-group',
          '--debug-stdout',
        ],
      },
      ready: {
        display: i18n('File Sharing'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, smbPort, {
            successMessage: i18n('Samba is accepting connections'),
            errorMessage: i18n('Samba is not accepting connections'),
          }),
      },
      requires: [],
    })
    .addHealthCheck('shared-volumes', {
      ready: {
        display: i18n('Shared Volumes'),
        fn: () =>
          unavailable.length
            ? {
                result: 'failure',
                message: `${i18n('These shares are offline because their shared volume is unavailable or no longer granted to Samba:')} ${unavailable.join(', ')}`,
              }
            : {
                result: 'success',
                message: i18n('Every share is online'),
              },
      },
      requires: ['smbd'],
    })
})
