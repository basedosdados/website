import axios from "axios";
import { accountIdLiteral } from "../../../lib/accountId";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

async function deleteAccount(id, token) {
  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      data: {
        query: `
        mutation DeleteAccount {
          DeleteAccount (id: ${accountIdLiteral(id)}) { ok }
        }`
      }
    })

    if (res?.data?.errors) return { ok: false, errors: res.data.errors.map((error) => error.message) }

    const data = res?.data?.data?.DeleteAccount
    if (!data) return { ok: false, errors: ["delete failed"] }
    return data
  } catch (error) {
    console.error(error)
    return { ok: false, errors: ["delete failed"] }
  }
}

export default async function handler(req, res) {
  const token = req.cookies.token

  const result = await deleteAccount(atob(req.query.p), token)
  if (result.ok !== true) return res.status(500).json(result)
  res.status(200).json(result)
}
