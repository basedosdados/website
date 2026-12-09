// @vitest-environment jsdom
import { vi } from "vitest"
import { act } from "@testing-library/react"
import useMinDuration from "../../hooks/useMinDuration"
import { renderHook } from "./renderHook"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("useMinDuration", () => {
  it("fica visível pelo tempo mínimo depois que o carregamento acaba", () => {
    const { result, rerender } = renderHook(({ active }) => useMinDuration(active, 600), {
      initialProps: { active: true },
    })
    expect(result.current).toBe(true)

    act(() => { vi.advanceTimersByTime(200) })
    rerender({ active: false })
    expect(result.current).toBe(true)

    act(() => { vi.advanceTimersByTime(399) })
    expect(result.current).toBe(true)

    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current).toBe(false)
  })

  it("esconde na hora quando o tempo mínimo já passou", () => {
    const { result, rerender } = renderHook(({ active }) => useMinDuration(active, 600), {
      initialProps: { active: true },
    })

    act(() => { vi.advanceTimersByTime(700) })
    rerender({ active: false })

    expect(result.current).toBe(false)
  })

  it("não aparece quando nunca esteve ativo", () => {
    const { result } = renderHook(({ active }) => useMinDuration(active), {
      initialProps: { active: false },
    })

    expect(result.current).toBe(false)
  })

  it("cancela o timer quando volta a ficar ativo", () => {
    const { result, rerender } = renderHook(({ active }) => useMinDuration(active, 600), {
      initialProps: { active: true },
    })

    rerender({ active: false })
    rerender({ active: true })
    act(() => { vi.advanceTimersByTime(1000) })

    expect(result.current).toBe(true)
  })
})
