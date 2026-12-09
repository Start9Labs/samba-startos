import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shareSource = z.union([
  z.looseObject({ type: z.literal('local') }),
  z.looseObject({ type: z.literal('shared'), volumeId: z.string() }),
])

const share = z.looseObject({
  source: shareSource,
  readWrite: z.array(z.string()).catch([]),
  readOnly: z.array(z.string()).catch([]),
})

const shape = z.looseObject({
  // username -> password. smbd's password database is rebuilt from this on each start.
  users: z.record(z.string(), z.string()).catch({}),
  // share name -> source and access.
  shares: z.record(z.string(), share).catch({
    Shared: { source: { type: 'local' }, readWrite: [], readOnly: [] },
  }),
  timeMachine: z
    .looseObject({
      enabled: z.boolean(),
      // Per-user cap in GB; null means no cap.
      maxSizeGb: z.number().int().positive().nullable(),
    })
    .catch({ enabled: true, maxSizeGb: 500 }),
})

export type Store = z.infer<typeof shape>
export type Share = z.infer<typeof share>

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'store.json' },
  shape,
)
