import axios from "axios";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

async function changeUserGcpEmail(email, token) {
  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      data: {
        query: `
          mutation ChangeUserGcpEmail($email: String!) {
            changeUserGcpEmail (email: $email) {
              ok
              errors
            }
          }
        `,
        variables: { email }
      }
    })
    const data = res.data?.data?.changeUserGcpEmail
    return data
  } catch (error) {
    console.error(error)
    return "err"
  }
}

export default async function handler(req, res) {
  const token = () => {
    if(req.query.q) return atob(req.query.q)
    return req.cookies.token
  }

  const result = await changeUserGcpEmail(atob(req.query.p), token())

  if(result.errors) return res.status(500).json({error: result.errors})
  if(result === "err") return res.status(500).json({error: "err"})

  res.status(200).json(result)
}
