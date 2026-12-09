import { act } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

export function createQueryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    logger: { log: () => {}, warn: () => {}, error: () => {} },
  })
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

export function flushQueryNotifications() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}
