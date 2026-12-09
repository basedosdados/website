const LOCALES = ["pt", "en", "es"]

export function localeSuffix(locale) {
  const value = LOCALES.includes(locale) ? locale : "pt"
  return value.charAt(0).toUpperCase() + value.slice(1)
}
