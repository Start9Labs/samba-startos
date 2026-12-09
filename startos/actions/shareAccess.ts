import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { splitAccess } from './pickers'

const { InputSpec, Value, Variants } = sdk

export const shareAccess = sdk.Action.withInput(
  'share-access',

  async ({ effects }) => ({
    name: i18n('Share Access'),
    description: i18n(
      'Choose which users can use a share, and whether they can change it. Pick the share first; its current users are filled in.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Shares'),
    visibility:
      Object.keys((await storeJson.read((s) => s.shares).const(effects)) ?? {})
        .length > 0
        ? 'enabled'
        : { disabled: i18n('There are no shares yet. Run Add Share first.') },
  }),

  InputSpec.of({
    share: Value.dynamicUnion(async () => {
      const store = await storeJson.read().once()
      const users = Object.fromEntries(
        Object.keys(store?.users ?? {})
          .sort()
          .map((u) => [u, u]),
      )
      const shares = Object.entries(store?.shares ?? {}).sort(([a], [b]) =>
        a.localeCompare(b),
      )
      return {
        name: i18n('Share'),
        variants: Variants.of(
          Object.fromEntries(
            shares.map(([name, share]) => [
              name,
              {
                name,
                spec: InputSpec.of({
                  readWrite: Value.multiselect({
                    name: i18n('Users with read and write access'),
                    description: i18n(
                      'Users who can open, change and add to this share.',
                    ),
                    values: users,
                    default: share.readWrite,
                  }),
                  readOnly: Value.multiselect({
                    name: i18n('Users with read-only access'),
                    description: i18n(
                      'Users who can open this share but not change it. A user chosen in both lists gets read and write access.',
                    ),
                    values: users,
                    default: share.readOnly,
                  }),
                }),
              },
            ]),
          ),
        ),
        default: shares[0]?.[0] ?? null,
        disabled: false,
      }
    }),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const name = input.share.selection
    const share = store?.shares[name]
    if (!store || !share) throw new Error(i18n('That share does not exist.'))
    const { readWrite, readOnly } = input.share.value
    // write, not merge: a merge unions arrays, so it cannot narrow access lists.
    await storeJson.write(effects, {
      ...store,
      shares: {
        ...store.shares,
        [name]: { ...share, ...splitAccess(readWrite, readOnly) },
      },
    })
  },
)
