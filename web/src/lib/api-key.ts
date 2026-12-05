// The user's key lives only in this browser and is attached to each model request.
const STORAGE = "openrouter-key"

export const readKey = () => localStorage.getItem(STORAGE) ?? ""
export const saveKey = (key: string) => (key ? localStorage.setItem(STORAGE, key) : localStorage.removeItem(STORAGE))
export const keyHeaders = (): Record<string, string> => {
  const key = readKey()
  return key ? { "x-openrouter-key": key } : {}
}
