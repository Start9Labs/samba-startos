import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

export const timeMachine = sdk.Action.withInput(
  'time-machine',

  async ({ effects }) => ({
    name: i18n('Time Machine Settings'),
    description: i18n(
      'Turn the Time Machine share on or off, and cap how much space each user’s Mac backups may take.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  InputSpec.of({
    enabled: Value.toggle({
      name: i18n('Enable Time Machine share'),
      description: i18n(
        'Offer a TimeMachine share that Macs can back up to. Turning it off keeps existing backups on the server.',
      ),
      default: true,
    }),
    maxSizeGb: Value.number({
      name: i18n('Size limit per user'),
      description: i18n(
        'The most space each user’s Time Machine backups may use. Time Machine deletes old backups to stay under it. Leave empty for no limit, which lets backups fill the server’s disk.',
      ),
      required: false,
      default: 500,
      integer: true,
      min: 1,
      units: 'GB',
    }),
  }),

  async () => {
    const tm = await storeJson.read((s) => s.timeMachine).once()
    return tm ? { enabled: tm.enabled, maxSizeGb: tm.maxSizeGb } : {}
  },

  async ({ effects, input }) => {
    await storeJson.merge(effects, {
      timeMachine: { enabled: input.enabled, maxSizeGb: input.maxSizeGb },
    })
  },
)
