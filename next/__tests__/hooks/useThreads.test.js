// @vitest-environment jsdom
import { vi } from "vitest"
import axios from "axios"
import { act, waitFor } from "@testing-library/react"
import useThreads from "../../hooks/useThreads"
import { renderHook } from "./renderHook"
import { createQueryWrapper, flushQueryNotifications } from "./chatbotQuery"

vi.mock("axios")

const THREADS = [{ id: "t1" }, { id: "t2" }]

function routes({ validate = true, threads = () => Promise.resolve({ data: THREADS }) } = {}) {
  axios.get.mockImplementation((url) => {
    if (url === "/api/user/validateToken") return Promise.resolve({ data: { success: validate } })
    if (url === "/api/user/refreshToken") return Promise.resolve({ data: { success: false } })
    if (url === "/api/chatbot/threads") return threads()
    return Promise.reject(new Error(url))
  })
}

function setup() {
  const { queryClient, wrapper } = createQueryWrapper()
  const { result } = renderHook(() => useThreads(), { wrapper })
  return { queryClient, result }
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(async () => {
  await flushQueryNotifications()
  vi.restoreAllMocks()
  axios.get.mockReset()
  axios.delete.mockReset()
})

describe("useThreads", () => {
  it("carrega as threads com a sessão válida", async () => {
    routes()
    const { result } = setup()

    await waitFor(() => expect(result.current.threads).toEqual(THREADS))
    expect(result.current.data).toEqual(THREADS)
    expect(result.current.error).toBeNull()
  })

  it("sem sessão tenta renovar, não chama a rota de threads e termina com erro", async () => {
    routes({ validate: false })
    const { result } = setup()

    await waitFor(() => expect(result.current.error?.message).toBe("Sessão não autorizada"))
    expect(axios.get).toHaveBeenCalledWith("/api/user/refreshToken")
    expect(axios.get).not.toHaveBeenCalledWith("/api/chatbot/threads")
    expect(result.current.isLoading).toBe(false)
    expect(result.current.threads).toEqual([])
  })

  it("401 na rota de threads limpa o cache da sessão", async () => {
    routes({ threads: () => Promise.reject({ response: { status: 401 } }) })
    const { queryClient, wrapper } = createQueryWrapper()
    const removeQueries = vi.spyOn(queryClient, "removeQueries")
    const { result } = renderHook(() => useThreads(), { wrapper })

    await waitFor(() => expect(result.current.error).toEqual({ response: { status: 401 } }))
    expect(removeQueries).toHaveBeenCalledWith({ queryKey: ["validateToken"] })
    expect(result.current.isLoading).toBe(false)
  })

  it("deleteThread apaga pelo id e recarrega a lista", async () => {
    routes()
    axios.delete.mockResolvedValue({})
    const { result } = setup()
    await waitFor(() => expect(result.current.threads).toEqual(THREADS))
    const threadCalls = () => axios.get.mock.calls.filter((c) => c[0] === "/api/chatbot/threads").length
    const before = threadCalls()

    await act(async () => { await result.current.deleteThread("t1") })

    expect(axios.delete).toHaveBeenCalledWith("/api/chatbot/threads", { params: { id: "t1" } })
    await waitFor(() => expect(threadCalls()).toBe(before + 1))
  })

  it("deleteThread com 403 limpa o cache e propaga o erro", async () => {
    routes()
    axios.delete.mockRejectedValue({ response: { status: 403 } })
    const { result, queryClient } = setup()
    await waitFor(() => expect(result.current.threads).toEqual(THREADS))
    const removeQueries = vi.spyOn(queryClient, "removeQueries")

    await act(async () => {
      await expect(result.current.deleteThread("t1")).rejects.toEqual({ response: { status: 403 } })
    })

    expect(removeQueries).toHaveBeenCalledWith({ queryKey: ["validateToken"] })
    await waitFor(() => expect(result.current.threads).toEqual(THREADS))
  })
})
