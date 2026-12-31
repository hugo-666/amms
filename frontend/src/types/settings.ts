/** Key -> serialized setting value map exchanged with `/users/me/settings`. */
export type UserSettings = Record<string, string | null>

/** Single-key update body for `PATCH /users/me/settings/{key}`. */
export interface SettingPatch {
  value: string
  /** Optional optimistic lock version */
  version?: number
}
