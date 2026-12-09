// @vitest-environment jsdom
import { vi } from "vitest"
import cookies from "js-cookie"
import useABTestVariant from "../../hooks/useABTestVariant"
import { renderHook } from "./renderHook"

const VARIANTS = ["A", "B"]

afterEach(() => {
  cookies.remove("teste")
  vi.restoreAllMocks()
})

describe("useABTestVariant", () => {
  it("usa a variante salva no cookie", () => {
    cookies.set("teste", "B")

    const { result } = renderHook(() => useABTestVariant("teste", VARIANTS))

    expect(result.current).toBe("B")
  })

  it("sorteia e salva quando não há cookie", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9)

    const { result } = renderHook(() => useABTestVariant("teste", VARIANTS))

    expect(result.current).toBe("B")
    expect(cookies.get("teste")).toBe("B")
  })

  it("sorteia de novo quando o cookie tem uma variante que não existe mais", () => {
    cookies.set("teste", "C")
    vi.spyOn(Math, "random").mockReturnValue(0)

    const { result } = renderHook(() => useABTestVariant("teste", VARIANTS))

    expect(result.current).toBe("A")
    expect(cookies.get("teste")).toBe("A")
  })
})
