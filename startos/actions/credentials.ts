import { utils } from '@start9labs/start-sdk'
import { i18n } from '../i18n'

export const newPassword = () =>
  utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 24 })

export const credentialsResult = (username: string, password: string) => ({
  version: '1' as const,
  title: i18n('Samba Credentials'),
  message: i18n(
    'Use these to connect to the file shares. Samba restarts to apply the change, which briefly drops open connections.',
  ),
  result: {
    type: 'group' as const,
    value: [
      {
        type: 'single' as const,
        name: i18n('Username'),
        description: null,
        value: username,
        masked: false,
        copyable: true,
        qr: false,
        launchable: false,
      },
      {
        type: 'single' as const,
        name: i18n('Password'),
        description: null,
        value: password,
        masked: true,
        copyable: true,
        qr: false,
        launchable: false,
      },
    ],
  },
})
