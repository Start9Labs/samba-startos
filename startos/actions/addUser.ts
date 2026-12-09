import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { nameTaken } from '../utils'
import { credentialsResult, newPassword } from './credentials'
import { sharesMultiselect, splitAccess } from './pickers'

const { InputSpec, Value } = sdk

export const addUser = sdk.Action.withInput(
  'add-user',

  async ({ effects }) => ({
    name: i18n('Add User'),
    description: i18n(
      'Create a Samba user with a generated password. Every user gets a private folder named after them and a Time Machine share; choose which other shares they can use.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Users'),
    visibility: 'enabled',
  }),

  InputSpec.of({
    username: Value.text({
      name: i18n('Username'),
      description: i18n(
        'Lowercase letters, digits, hyphens and underscores, starting with a letter. It also names the user’s private folder.',
      ),
      required: true,
      default: null,
      patterns: [
        {
          regex: '^[a-z][a-z0-9_-]{0,31}$',
          description: i18n(
            'Up to 32 lowercase letters, digits, hyphens or underscores, starting with a letter',
          ),
        },
      ],
    }),
    readWrite: sharesMultiselect(
      i18n('Shares with read and write access'),
      i18n('Shares this user can open, change and add to.'),
    ),
    readOnly: sharesMultiselect(
      i18n('Shares with read-only access'),
      i18n(
        'Shares this user can open but not change. A share chosen in both lists gets read and write access.',
      ),
    ),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    if (!store) throw new Error(i18n('store.json is missing'))
    const username = input.username
    if (username in store.users) {
      throw new Error(
        i18n(
          'That user already exists. Use Reset Password to give it a new password.',
        ),
      )
    }
    if (nameTaken(username, store.users, store.shares)) {
      throw new Error(
        i18n(
          'That name is reserved or already used by a user or share. Choose another.',
        ),
      )
    }

    const { readWrite, readOnly } = splitAccess(input.readWrite, input.readOnly)
    const shares = Object.fromEntries(
      Object.entries(store.shares).map(([name, share]) => [
        name,
        {
          ...share,
          ...splitAccess(
            readWrite.includes(name)
              ? [...share.readWrite, username]
              : share.readWrite,
            readOnly.includes(name)
              ? [...share.readOnly, username]
              : share.readOnly,
          ),
        },
      ]),
    )

    const password = newPassword()
    // write, not merge: a merge unions arrays, so it cannot narrow access lists.
    await storeJson.write(effects, {
      ...store,
      users: { ...store.users, [username]: password },
      shares,
    })

    return credentialsResult(username, password)
  },
)
