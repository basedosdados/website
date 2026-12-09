import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/team/getTeamMembers"
import { createMocks, gqlResponse } from "../helpers"

vi.mock("axios")

beforeEach(() => {
  vi.stubEnv("BACKEND_AUTH_EMAIL", " admin@x.org ")
  vi.stubEnv("BACKEND_AUTH_PASSWORD", 'se"nha\\')
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("GET /api/team/getTeamMembers", () => {
  it("manda as credenciais do backend e a equipe em variables", async () => {
    axios
      .mockResolvedValueOnce(gqlResponse({ authToken: { token: "admin-tok" } }))
      .mockResolvedValueOnce(gqlResponse({ allAccount: { edges: [] } }))
    const { req, res } = createMocks({ query: { team: 'dados"x', locale: "en" } })

    await handler(req, res)

    const auth = axios.mock.calls[0][0].data
    expect(auth.variables).toEqual({ email: "admin@x.org", password: 'se"nha\\' })
    expect(auth.query).not.toContain("admin@x.org")

    const members = axios.mock.calls[1][0]
    expect(members.headers).toEqual({ Authorization: "Bearer admin-tok" })
    expect(members.data.variables).toEqual({ team: 'dados"x' })
    expect(members.data.query).toContain("careers_Team_Slug: $team")
  })
})
