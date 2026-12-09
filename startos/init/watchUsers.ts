import { addUser } from '../actions/addUser'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

export const watchUsers = sdk.setupOnInit(async (effects) => {
  const users = await storeJson.read((s) => s.users).const(effects)
  if (!users || Object.keys(users).length === 0) {
    await sdk.action.createOwnTask(effects, addUser, 'critical', {
      reason: i18n('Create a Samba user so you can connect to the file shares'),
    })
  }
})
