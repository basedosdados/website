import { vi } from "vitest"
import axios from "axios"
import toggle from "../../../pages/api/tables/toggleTableUpdateNotification"
import getStatus from "../../../pages/api/tables/getStatusTableUpdateNotification"
import disableAll from "../../../pages/api/tables/disableAllTableUpdateNotifications"
import { createMocks, b64, gqlResponse } from "../helpers"

vi.mock("axios")

const TABLE_ID = "9a2368e4-2fa6-4b42-88b7-026aa048f5ab"

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/tables/toggleTableUpdateNotification", () => {
  it.each([
    ["false", "TableUpadateNotification"],
    ["true", "DeactivateTableUpadateNotification"],
  ])("s=%s chama %s com tableId e userId (Int) em variables", async (status, mutation) => {
    axios.mockResolvedValue(gqlResponse({ [mutation]: { tableUpdateSubscription: { id: "1" } } }))
    const { req, res } = createMocks({ query: { p: b64("70"), q: b64(TABLE_ID), s: b64(status) }, cookies: { token: "tok" } })

    await toggle(req, res)

    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain(`${mutation}(tableId: $tableId, userId: $userId)`)
    expect(call.data.variables).toEqual({ tableId: TABLE_ID, userId: 70 })
    expect(res.statusCode).toBe(200)
  })

  it("500 sem chamar o backend quando o usuário não é numérico", async () => {
    const { req, res } = createMocks({ query: { p: b64("70) { x"), q: b64(TABLE_ID), s: b64("false") } })

    await toggle(req, res)

    expect(axios).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(500)
  })
})

describe("GET /api/tables/getStatusTableUpdateNotification", () => {
  it("manda tableId e userId em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ statusTableUpdateNotification: { status: true } }))
    const { req, res } = createMocks({ query: { p: b64("70"), q: b64(TABLE_ID) }, cookies: { token: "tok" } })

    await getStatus(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ tableId: TABLE_ID, userId: 70 })
    expect(res.body).toEqual({ status: true })
  })
})

describe("GET /api/tables/disableAllTableUpdateNotifications", () => {
  it("manda o userId em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ DeactivateAllTableUpadateNotification: { success: true, deactivatedCount: 2 } }))
    const { req, res } = createMocks({ query: { p: b64("70") }, cookies: { token: "tok" } })

    await disableAll(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ userId: 70 })
    expect(res.body).toEqual({ success: true, deactivatedCount: 2 })
  })
})
