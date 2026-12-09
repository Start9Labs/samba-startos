export const DEFAULT_LANG = 'en_US'

const dict = {
  // actions/addShare.ts
  'Add Share': 0,
  'Share a folder over SMB: a new folder on Samba’s own storage, or a shared volume granted to Samba. Choose which users can use it.': 1,
  Shares: 2,
  'Share name': 3,
  'The name users see and connect to. Letters, digits, spaces, hyphens and underscores.': 4,
  'Up to 32 letters, digits, spaces, hyphens or underscores, starting with a letter or digit': 5,
  Folder: 6,
  'A new folder on Samba’s own storage, or a shared volume. A shared volume appears here once you grant it to Samba.': 7,
  'A new folder on Samba': 8,
  'read-only': 9,
  'Users with read and write access': 10,
  'Users who can open, change and add to this share.': 11,
  'Users with read-only access': 12,
  'Users who can open this share but not change it. A user chosen in both lists gets read and write access.': 13,
  'store.json is missing': 14,
  'That name is reserved or already used by a user or share. Choose another.': 15,
  'That shared volume is no longer granted to Samba.': 16,
  'That shared volume is already shared as:': 17,
  'Samba has read-only access to that shared volume. Put its users under read-only access, or grant Samba read and write access to the volume.': 18,
  // actions/addUser.ts
  'Add User': 19,
  'Create a Samba user with a generated password. Every user gets a private folder named after them and a Time Machine share; choose which other shares they can use.': 20,
  Users: 21,
  Username: 22,
  'Lowercase letters, digits, hyphens and underscores, starting with a letter. It also names the user’s private folder.': 23,
  'Up to 32 lowercase letters, digits, hyphens or underscores, starting with a letter': 24,
  'Shares with read and write access': 25,
  'Shares this user can open, change and add to.': 26,
  'Shares with read-only access': 27,
  'Shares this user can open but not change. A share chosen in both lists gets read and write access.': 28,
  'That user already exists. Use Reset Password to give it a new password.': 29,
  // actions/credentials.ts
  'Samba Credentials': 30,
  'Use these to connect to the file shares. Samba restarts to apply the change, which briefly drops open connections.': 31,
  Password: 32,
  // actions/pickers.ts
  User: 33,
  Share: 34,
  // actions/removeShare.ts
  'Remove Share': 35,
  'Stop sharing a folder. Its files are not deleted: a folder on Samba stays on the server, and a shared volume is left untouched.': 36,
  'Every user loses access to this share immediately. Adding a share with the same name later brings back a folder on Samba with its files.': 37,
  'There are no shares yet. Run Add Share first.': 38,
  'That share does not exist.': 39,
  // actions/removeUser.ts
  'Remove User': 40,
  'Delete a Samba user so it can no longer connect, and take it off every share. Its private folder and Time Machine backups stay on the server.': 41,
  'The user loses access immediately. Adding a user with the same name later gives that user the old private folder and backups.': 42,
  'There are no users yet. Run Add User first.': 43,
  'That user does not exist.': 44,
  // actions/resetPassword.ts
  'Reset Password': 45,
  'Generate a new password for a Samba user. The old password stops working.': 46,
  // actions/shareAccess.ts
  'Share Access': 47,
  'Choose which users can use a share, and whether they can change it. Pick the share first; its current users are filled in.': 48,
  // actions/timeMachine.ts
  'Time Machine Settings': 49,
  'Turn the Time Machine share on or off, and cap how much space each user’s Mac backups may take.': 50,
  'Enable Time Machine share': 51,
  'Offer a TimeMachine share that Macs can back up to. Turning it off keeps existing backups on the server.': 52,
  'Size limit per user': 53,
  'The most space each user’s Time Machine backups may use. Time Machine deletes old backups to stay under it. Leave empty for no limit, which lets backups fill the server’s disk.': 54,
  // init/watchUsers.ts
  'Create a Samba user so you can connect to the file shares': 55,
  // interfaces.ts
  'File Shares': 56,
  'SMB file shares for Windows, macOS and Linux. Connect with a Samba user created in Actions.': 57,
  // main.ts
  'File Sharing': 58,
  'Samba is accepting connections': 59,
  'Samba is not accepting connections': 60,
  'Shared Volumes': 61,
  'These shares are offline because their shared volume is unavailable or no longer granted to Samba:': 62,
  'Every share is online': 63,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
