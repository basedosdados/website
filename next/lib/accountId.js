export function accountIdDigits(id) {
  const value = String(id ?? "").trim()
  if (!/^\d+$/.test(value)) throw new Error("Invalid account id")
  return value
}

export function accountIdLiteral(id) {
  return `"${accountIdDigits(id)}"`
}
