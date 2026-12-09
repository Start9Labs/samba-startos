import { sdk } from '../sdk'
import { addShare } from './addShare'
import { addUser } from './addUser'
import { removeShare } from './removeShare'
import { removeUser } from './removeUser'
import { resetPassword } from './resetPassword'
import { shareAccess } from './shareAccess'
import { timeMachine } from './timeMachine'

export const actions = sdk.Actions.of()
  .addAction(addUser)
  .addAction(resetPassword)
  .addAction(removeUser)
  .addAction(addShare)
  .addAction(shareAccess)
  .addAction(removeShare)
  .addAction(timeMachine)
