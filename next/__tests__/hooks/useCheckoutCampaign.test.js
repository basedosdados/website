// @vitest-environment jsdom
import { vi } from "vitest"
import useCheckoutCampaign from "../../hooks/useCheckoutCampaign.hook"
import { consumeCheckoutCampaignRedirect } from "../../utils"
import { renderHook } from "./renderHook"

vi.mock("../../utils", () => ({ consumeCheckoutCampaignRedirect: vi.fn() }))

describe("useCheckoutCampaign", () => {
  it("passa o router para consumeCheckoutCampaignRedirect", () => {
    renderHook(() => useCheckoutCampaign())

    expect(consumeCheckoutCampaignRedirect).toHaveBeenCalledTimes(1)
    expect(consumeCheckoutCampaignRedirect.mock.calls[0][0]).toMatchObject({ isReady: true, asPath: "/" })
  })
})
