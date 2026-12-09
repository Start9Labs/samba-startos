import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { nameTaken, shareNamePattern } from '../utils'
import { splitAccess, usersMultiselect } from './pickers'

const { InputSpec, Value } = sdk

export const addShare = sdk.Action.withInput(
  'add-share',

  async ({ effects }) => ({
    name: i18n('Add Share'),
    description: i18n(
      'Share a folder over SMB: a new folder on Samba’s own storage, or a shared volume granted to Samba. Choose which users can use it.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Shares'),
    visibility: 'enabled',
  }),

  InputSpec.of({
    name: Value.text({
      name: i18n('Share name'),
      description: i18n(
        'The name users see and connect to. Letters, digits, spaces, hyphens and underscores.',
      ),
      required: true,
      default: null,
      patterns: [
        {
          regex: shareNamePattern,
          description: i18n(
            'Up to 32 letters, digits, spaces, hyphens or underscores, starting with a letter or digit',
          ),
        },
      ],
    }),
    source: Value.dynamicSelect(async ({ effects }) => {
      const grants = await sdk.getSharedVolumes(effects).once()
      return {
        name: i18n('Folder'),
        description: i18n(
          'A new folder on Samba’s own storage, or a shared volume. A shared volume appears here once you grant it to Samba.',
        ),
        values: {
          local: i18n('A new folder on Samba'),
          ...Object.fromEntries(
            grants.map((g) => [
              g.id,
              g.readonly ? `${g.name} (${i18n('read-only')})` : g.name,
            ]),
          ),
        },
        default: 'local',
      }
    }),
    readWrite: usersMultiselect(
      i18n('Users with read and write access'),
      i18n('Users who can open, change and add to this share.'),
    ),
    readOnly: usersMultiselect(
      i18n('Users with read-only access'),
      i18n(
        'Users who can open this share but not change it. A user chosen in both lists gets read and write access.',
      ),
    ),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    if (!store) throw new Error(i18n('store.json is missing'))
    const name = input.name.trim()
    if (nameTaken(name, store.users, store.shares)) {
      throw new Error(
        i18n(
          'That name is reserved or already used by a user or share. Choose another.',
        ),
      )
    }

    let source: { type: 'local' } | { type: 'shared'; volumeId: string } = {
      type: 'local',
    }
    if (input.source !== 'local') {
      const grant = (await sdk.getSharedVolumes(effects).once()).find(
        (g) => g.id === input.source,
      )
      if (!grant) {
        throw new Error(
          i18n('That shared volume is no longer granted to Samba.'),
        )
      }
      const existing = Object.entries(store.shares).find(
        ([, s]) => s.source.type === 'shared' && s.source.volumeId === grant.id,
      )
      if (existing) {
        throw new Error(
          `${i18n('That shared volume is already shared as:')} ${existing[0]}`,
        )
      }
      if (grant.readonly && input.readWrite.length) {
        throw new Error(
          i18n(
            'Samba has read-only access to that shared volume. Put its users under read-only access, or grant Samba read and write access to the volume.',
          ),
        )
      }
      source = { type: 'shared', volumeId: grant.id }
    }

    await storeJson.merge(effects, {
      shares: {
        ...store.shares,
        [name]: { source, ...splitAccess(input.readWrite, input.readOnly) },
      },
    })
  },
)
