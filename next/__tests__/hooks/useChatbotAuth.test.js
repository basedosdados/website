// @vitest-environment jsdom
import { vi } from "vitest"
import axios from "axios"
import { act } from "@testing-library/react"
import useChatbotAuth from "../../hooks/useChatbotAuth"
import { renderHook } from "./renderHook"
import { createQueryWrapper } from "./chatbotQuery"

vi.mock("axios")

function setup() {
  const { queryClient, wrapper } = createQueryWrapper()
  const { result } = renderHook(() => useChatbotAuth(), { wrapper })
  return { queryClient, auth: result.current }
}

function mockRoutes({ validate, refresh }) {
  axios.get.mockImplementation((url) => {
    if (url === "/api/user/validateToken") return Promise.resolve({ data: { success: validate.shift() } })
    if (url === "/api/user/refreshToken") return Promise.resolve({ data: { success: refresh } })
    return Promise.reject(new Error(url))
  })
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  axios.get.mockReset()
})

describe("useChatbotAuth", () => {
  it("token válido: libera sem renovar", async () => {
    mockRoutes({ validate: [true], refresh: true })
    const { auth } = setup()

    let token
    await act(async () => { token = await auth.getAccessToken() })

    expect(token).toBe(true)
    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it("token expirado: renova, limpa o cache e valida de novo", async () => {
    mockRoutes({ validate: [false, true], refresh: true })
    const { auth } = setup()

    let ok
    await act(async () => { ok = await auth.ensureSession() })

    expect(ok).toBe(true)
    expect(axios.get.mock.calls.map((c) => c[0])).toEqual([
      "/api/user/validateToken",
      "/api/user/refreshToken",
      "/api/user/validateToken",
    ])
  })

  it("renovação falha: devolve null e limpa as threads em cache", async () => {
    mockRoutes({ validate: [false], refresh: false })
    const { auth, queryClient } = setup()
    queryClient.setQueryData(["chatbotThreads"], [{ id: 1 }])

    let token
    await act(async () => { token = await auth.getAccessToken() })

    expect(token).toBeNull()
    expect(queryClient.getQueryData(["chatbotThreads"])).toBeUndefined()
  })

  it("erro de rede conta como sessão inválida", async () => {
    axios.get.mockRejectedValue(new Error("network"))
    const { auth } = setup()

    expect(await auth.validateToken()).toBe(false)
    expect(await auth.refreshToken()).toBe(false)
  })

  it("reaproveita a validação recente", async () => {
    mockRoutes({ validate: [true], refresh: true })
    const { auth } = setup()

    await auth.validateToken()
    await auth.validateToken()

    expect(axios.get).toHaveBeenCalledTimes(1)
  })
})
