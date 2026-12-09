import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { credentialsResult, newPassword } from './credentials'
import { userSelect } from './pickers'

const { InputSpec } = sdk

export const resetPassword = sdk.Action.withInput(
  'reset-password',

  async ({ effects }) => ({
    name: i18n('Reset Password'),
    description: i18n(
      'Generate a new password for a Samba user. The old password stops working.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Users'),
    visibility:
      Object.keys((await storeJson.read((s) => s.users).const(effects)) ?? {})
        .length > 0
        ? 'enabled'
        : { disabled: i18n('There are no users yet. Run Add User first.') },
  }),

  InputSpec.of({ username: userSelect }),

  async () => ({}),

  async ({ effects, input }) => {
    const users = (await storeJson.read((s) => s.users).once()) ?? {}
    if (!(input.username in users)) {
      throw new Error(i18n('That user does not exist.'))
    }
    const password = newPassword()
    await storeJson.merge(effects, {
      users: { ...users, [input.username]: password },
    })
    return credentialsResult(input.username, password)
  },
)
