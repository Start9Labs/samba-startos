import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { shareSelect } from './pickers'

const { InputSpec } = sdk

export const removeShare = sdk.Action.withInput(
  'remove-share',

  async ({ effects }) => ({
    name: i18n('Remove Share'),
    description: i18n(
      'Stop sharing a folder. Its files are not deleted: a folder on Samba stays on the server, and a shared volume is left untouched.',
    ),
    warning: i18n(
      'Every user loses access to this share immediately. Adding a share with the same name later brings back a folder on Samba with its files.',
    ),
    allowedStatuses: 'any',
    group: i18n('Shares'),
    visibility:
      Object.keys((await storeJson.read((s) => s.shares).const(effects)) ?? {})
        .length > 0
        ? 'enabled'
        : { disabled: i18n('There are no shares yet. Run Add Share first.') },
  }),

  InputSpec.of({ name: shareSelect }),

  async () => ({}),

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    if (!store || !(input.name in store.shares)) {
      throw new Error(i18n('That share does not exist.'))
    }
    const { [input.name]: _removed, ...shares } = store.shares
    // write, not merge: a merge cannot delete a key.
    await storeJson.write(effects, { ...store, shares })
  },
)
