import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/removeSubscriptionImmediately"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const request = () => createMocks({ query: { p: b64("sub_42") }, cookies: { token: "tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/stripe/removeSubscriptionImmediately", () => {
  it("cancela na hora e devolve success quando a mutation retorna null", async () => {
    axios.mockResolvedValue(gqlResponse({ deleteStripeSubscriptionImmediately: null }))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain("deleteStripeSubscriptionImmediately")
    expect(call.data.variables).toEqual({ subscriptionId: "sub_42" })
  })

  it("500 com os erros da mutation", async () => {
    axios.mockResolvedValue(
      gqlResponse({ deleteStripeSubscriptionImmediately: { subscription: null, errors: ["not_found"] } }),
    )
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: ["not_found"], success: false })
  })

  it("500 com os erros do GraphQL", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "not_logged_in" }]))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: [{ message: "not_logged_in" }] })
  })

  it("500 genérico quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err" })
  })
})
