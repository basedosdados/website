import axios from "axios";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/account/account_activate_confirm`

async function activeAccount(
  id,
  token
) {
  try {
    await axios.post(`${API_URL}/${encodeURIComponent(id)}/${encodeURIComponent(token)}/`)
    return true
  } catch (error) {
    console.error(error)
    return false
  }
}

export default async function handler(req, res) {
  const { q, p } = req.query

  if (!q || !p) return res.status(400).json({ success: false })

  const activated = await activeAccount(q, p)
  if (!activated) return res.status(500).json({ success: false })

  res.status(200).json({ success: true })
}
