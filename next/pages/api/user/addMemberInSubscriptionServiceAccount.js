import axios from "axios";
import { accountIdLiteral } from "../../../lib/accountId";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

function getBDProSubscriptionId(subscriptions = []) {
  const match = subscriptions.find((subscription) => {
    const slug = (subscription?.stripeSubscription || "").toLowerCase()
    return slug.includes("bd_pro") || slug.includes("empresas")
  })
  return match?._id || null
}

async function addMemberInSubscriptionServiceAccount(idAdmin, email, token) {
  let subscriptionId = null

  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      data: {
        query: `
          query GetAdminSubscriptions {
            allAccount (id: ${accountIdLiteral(idAdmin)}) {
              edges {
                node {
                  internalSubscription (isActive: true, first: 20) {
                    edges {
                      node {
                        _id
                        stripeSubscription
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
    const subscriptions = res?.data?.data?.allAccount?.edges?.[0]?.node?.internalSubscription?.edges?.map((edge) => edge?.node) || []
    subscriptionId = getBDProSubscriptionId(subscriptions)
    if (!subscriptionId) return { errors: ["subscription_not_found"] }
  } catch (error) {
    return "err"
  }

  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      data: {
        query: `
          mutation AddStripeSubscriptionServiceAccount($email: String!, $subscriptionId: ID!) {
            addStripeSubscriptionServiceAccount(email: $email, subscriptionId: $subscriptionId) {
              ok
              errors
            }
          }
        `,
        variables: { email, subscriptionId }
      }
    })
    return res.data?.data?.addStripeSubscriptionServiceAccount
  } catch(err) {
    return "err"
  }
}

export default async function handler(req, res) {
  const token = () => {
    if(req.query.q) return atob(req.query.q)
    return req.cookies.token
  }

  const result = await addMemberInSubscriptionServiceAccount(atob(req.query.r), atob(req.query.p), token())

  if(result.errors) return res.status(500).json({error: result.errors, success: false})
  if(result === "err") return res.status(500).json({error: "err", success: false})

  res.status(200).json({success: true})
}
