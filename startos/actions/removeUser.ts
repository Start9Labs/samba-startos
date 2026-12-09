import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { userSelect } from './pickers'

const { InputSpec } = sdk

export const removeUser = sdk.Action.withInput(
  'remove-user',

  async ({ effects }) => ({
    name: i18n('Remove User'),
    description: i18n(
      'Delete a Samba user so it can no longer connect, and take it off every share. Its private folder and Time Machine backups stay on the server.',
    ),
    warning: i18n(
      'The user loses access immediately. Adding a user with the same name later gives that user the old private folder and backups.',
    ),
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
    const store = await storeJson.read().once()
    if (!store || !(input.username in store.users)) {
      throw new Error(i18n('That user does not exist.'))
    }
    const { [input.username]: _removed, ...users } = store.users
    const shares = Object.fromEntries(
      Object.entries(store.shares).map(([name, share]) => [
        name,
        {
          ...share,
          readWrite: share.readWrite.filter((u) => u !== input.username),
          readOnly: share.readOnly.filter((u) => u !== input.username),
        },
      ]),
    )
    // write, not merge: a merge cannot delete a key.
    await storeJson.write(effects, { ...store, users, shares })
  },
)
