import { vi } from "vitest"
import axios from "axios"
import getMembers from "../../../pages/api/user/getMembers"
import getAlreadySubscribed from "../../../pages/api/user/getAlreadySubscribed"
import addMember from "../../../pages/api/user/addMemberInSubscription"
import addServiceAccount from "../../../pages/api/user/addMemberInSubscriptionServiceAccount"
import removeMember from "../../../pages/api/user/removeMemberInSubscription"
import removeAllMembers from "../../../pages/api/user/removeAllMembersInSubscription"
import { createMocks, b64, gqlResponse } from "../helpers"

vi.mock("axios")

const adminSubscriptions = gqlResponse({
  allAccount: {
    edges: [
      {
        node: {
          internalSubscription: {
            edges: [
              { node: { _id: "7", stripeSubscription: "chatbot" } },
              { node: { _id: "42", stripeSubscription: "bd_pro" } },
            ],
          },
        },
      },
    ],
  },
})

const noSubscriptions = gqlResponse({ allAccount: { edges: [{ node: { internalSubscription: { edges: [] } } }] } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("consultas de conta por id", () => {
  it.each([
    ["getMembers", getMembers],
    ["getAlreadySubscribed", getAlreadySubscribed],
  ])("%s escreve o id na query, onde o owner_required do backend o encontra", async (_, handler) => {
    axios.mockResolvedValue(gqlResponse({ allAccount: { edges: [{ node: {} }] } }))
    const { req, res } = createMocks({ query: { p: b64("10") }, cookies: { token: "tok" } })

    await handler(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(query).toContain('allAccount (id: "10")')
    expect(variables).toBeUndefined()
    expect(res.statusCode).toBe(200)
  })

  it.each([
    ["getMembers", getMembers],
    ["getAlreadySubscribed", getAlreadySubscribed],
  ])("%s responde 500 sem consultar o backend quando o id não é numérico", async (_, handler) => {
    const { req, res } = createMocks({ query: { p: b64('10") { edges } }') }, cookies: { token: "tok" } })

    await handler(req, res)

    expect(axios).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(500)
  })
})

describe.each([
  ["addMemberInSubscription", addMember, "addStripeSubscriptionMember", { r: "1", p: "10" }, { accountId: "10", subscriptionId: "42" }],
  ["addMemberInSubscriptionServiceAccount", addServiceAccount, "addStripeSubscriptionServiceAccount", { r: "1", p: 'sa"@x.iam' }, { email: 'sa"@x.iam', subscriptionId: "42" }],
  ["removeMemberInSubscription", removeMember, "removeStripeSubscriptionMember", { r: "1", p: "10" }, { accountId: "10", subscriptionId: "42" }],
  ["removeAllMembersInSubscription", removeAllMembers, "removeAllStripeSubscriptionMembers", { p: "1" }, { subscriptionId: "42" }],
])("GET /api/user/%s", (_, handler, mutation, params, expectedVariables) => {
  const request = () =>
    createMocks({
      query: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, b64(v)])),
      cookies: { token: "tok" },
    })

  it("busca a assinatura BD Pro do admin (id escrito na query) e chama a mutation com variables", async () => {
    axios
      .mockResolvedValueOnce(adminSubscriptions)
      .mockResolvedValueOnce(gqlResponse({ [mutation]: { ok: true, errors: null } }))
    const { req, res } = request()

    await handler(req, res)

    const lookup = axios.mock.calls[0][0].data
    expect(lookup.variables).toBeUndefined()
    expect(lookup.query).toContain('allAccount (id: "1")')

    const call = axios.mock.calls[1][0].data
    expect(call.query).toContain(mutation)
    expect(call.query).not.toContain('"42"')
    expect(call.variables).toEqual(expectedVariables)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
  })

  it("500 sem assinatura BD Pro, sem chamar a mutation", async () => {
    axios.mockResolvedValueOnce(noSubscriptions)
    const { req, res } = request()

    await handler(req, res)

    expect(axios).toHaveBeenCalledTimes(1)
    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: ["subscription_not_found"], success: false })
  })

  it("500 quando a consulta falha", async () => {
    axios.mockRejectedValueOnce(new Error("network"))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
  })
})
