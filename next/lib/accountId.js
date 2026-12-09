// O `owner_required` do backend (backend/custom/graphql_jwt.py) descobre o dono
// da conta procurando `id: "123"` no texto da requisição, e não nas variables.
// Por isso, nas operações do modelo Account (allAccount, CreateUpdateAccount,
// DeleteAccount), o id precisa ir escrito na query. Só dígitos são aceitos, o
// que impede injetar texto na query.
export function accountIdDigits(id) {
  const value = String(id ?? "").trim()
  if (!/^\d+$/.test(value)) throw new Error("Invalid account id")
  return value
}

export function accountIdLiteral(id) {
  return `"${accountIdDigits(id)}"`
}
