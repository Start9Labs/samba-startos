import { i18n } from './i18n'
import { sdk } from './sdk'
import { smbExternalPort, smbPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const multi = sdk.MultiHost.of(effects, 'smb')
  const origin = await multi.bindPort(smbPort, {
    protocol: null,
    transport: 'tcp',
    addSsl: null,
    preferredExternalPort: smbExternalPort,
    secure: { ssl: false },
  })

  const smb = sdk.createInterface(effects, {
    name: i18n('File Shares'),
    id: 'smb',
    description: i18n(
      'SMB file shares for Windows, macOS and Linux. Connect with a Samba user created in Actions.',
    ),
    type: 'api',
    masked: false,
    schemeOverride: { ssl: 'smb', noSsl: 'smb' },
    username: null,
    path: '',
    query: {},
  })

  return [await origin.export([smb])]
})
