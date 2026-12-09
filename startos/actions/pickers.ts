import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { Value } = sdk

const options = (names: string[]) =>
  Object.fromEntries([...names].sort().map((n) => [n, n]))

const readUsers = async () =>
  Object.keys((await storeJson.read((s) => s.users).once()) ?? {})

const readShares = async () =>
  Object.keys((await storeJson.read((s) => s.shares).once()) ?? {})

export const userSelect = Value.dynamicSelect(async () => {
  const users = await readUsers()
  return {
    name: i18n('User'),
    values: options(users),
    default: users.sort()[0] ?? '',
  }
})

export const shareSelect = Value.dynamicSelect(async () => {
  const shares = await readShares()
  return {
    name: i18n('Share'),
    values: options(shares),
    default: shares.sort()[0] ?? '',
  }
})

export const usersMultiselect = (name: string, description: string) =>
  Value.dynamicMultiselect(async () => ({
    name,
    description,
    values: options(await readUsers()),
    default: [],
  }))

export const sharesMultiselect = (name: string, description: string) =>
  Value.dynamicMultiselect(async () => ({
    name,
    description,
    values: options(await readShares()),
    default: [],
  }))

// Write access wins when a name is in both lists.
export const splitAccess = (readWrite: string[], readOnly: string[]) => ({
  readWrite: [...new Set(readWrite)].sort(),
  readOnly: [...new Set(readOnly)].filter((n) => !readWrite.includes(n)).sort(),
})
