// @vitest-environment jsdom
import { vi } from "vitest"
import { fireEvent, screen } from "@testing-library/react"
import Toggle from "../../components/atoms/Toggle"
import { renderWithChakra } from "./render"

describe("Toggle", () => {
  it("repassa o estado e o onChange para o switch", () => {
    const onChange = vi.fn()
    renderWithChakra(<Toggle isChecked={false} onChange={onChange} aria-label="notificar" />)

    const input = screen.getByRole("checkbox", { name: "notificar" })
    expect(input).not.toBeChecked()

    fireEvent.click(input)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("respeita isChecked e isDisabled", () => {
    renderWithChakra(<Toggle isChecked isDisabled onChange={() => {}} aria-label="notificar" />)

    const input = screen.getByRole("checkbox", { name: "notificar" })
    expect(input).toBeChecked()
    expect(input).toBeDisabled()
  })
})
