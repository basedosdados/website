import axios from "axios";
import { accountIdLiteral } from "../../../lib/accountId";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

async function getMembers(id, token) {
  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      data: {
        query: `
          query GetMembers {
            allAccount (id: ${accountIdLiteral(id)}) {
              edges {
                node {
                  subscriptionSet (isActive: true) {
                    edges {
                      node {
                        subscribers {
                          edges {
                            node {
                              firstName
                              lastName
                              email
                              picture
                            }
                          }
                        }
                        admin {
                          firstName
                          lastName
                          email
                          picture
                        }
                      }
                    }
                  }
                  internalSubscription (isActive: true, first: 20) {
                    edges {
                      node {
                        stripeSubscription
                        subscribers {
                          edges {
                            node {
                              firstName
                              lastName
                              email
                              picture
                            }
                          }
                        }
                        admin {
                          firstName
                          lastName
                          email
                          picture
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        `
      }
    })
    const data = res.data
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

  const result = await getMembers(atob(req.query.p), token())

  if(result.errors) return res.status(500).json({error: result.errors})
  if(result === "err") return res.status(500).json({error: "err"})

  const accountNode = result?.data?.allAccount?.edges?.[0]?.node
  const internalSubscriptions = accountNode?.internalSubscription?.edges || []
  const bdProSubscription = internalSubscriptions.find((edge) => {
    const slug = (edge?.node?.stripeSubscription || "").toLowerCase()
    return slug.includes("bd_pro") || slug.includes("empresas")
  })

  res.status(200).json({
    ...accountNode,
    internalSubscription: {
      edges: bdProSubscription ? [bdProSubscription] : []
    }
  })
}
