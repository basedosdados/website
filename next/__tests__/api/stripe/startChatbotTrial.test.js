import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/startChatbotTrial"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const request = () => createMocks({ query: { p: b64("price_bot") }, cookies: { token: "tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/stripe/startChatbotTrial", () => {
  it("inicia o trial e devolve a data de fim", async () => {
    axios.mockResolvedValue(
      gqlResponse({ startChatbotTrial: { chatbotTrialEndsAt: "2026-12-07T00:00:00Z", errors: [] } }),
    )
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ started: true, chatbotTrialEndsAt: "2026-12-07T00:00:00Z" })
    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.variables).toEqual({ priceId: "price_bot" })
  })

  it.each([
    ["a mutation devolve errors", () => axios.mockResolvedValue(gqlResponse({ startChatbotTrial: { errors: ["already_used"] } }))],
    ["a mutation devolve null", () => axios.mockResolvedValue(gqlResponse({ startChatbotTrial: null }))],
    ["o GraphQL responde errors", () => axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))],
    ["a requisição falha", () => axios.mockRejectedValue(new Error("network"))],
  ])("200 com started: false quando %s", async (_, arrange) => {
    arrange()
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ started: false })
  })
})
