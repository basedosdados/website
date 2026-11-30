import { vi } from "vitest"

export function createMocks({ query = {}, cookies = {}, headers = {}, body, method = "GET" } = {}) {
  const req = { query, cookies, headers, body, method }
  const res = {
    statusCode: undefined,
    body: undefined,
    headers: {},
    setHeader: vi.fn((name, value) => {
      res.headers[name] = value
      return res
    }),
    status: vi.fn((code) => {
      res.statusCode = code
      return res
    }),
    json: vi.fn((payload) => {
      res.body = payload
      return res
    }),
  }
  return { req, res }
}

export const b64 = (value) => Buffer.from(String(value)).toString("base64")

export const gqlResponse = (data) => ({ data: { data } })
export const gqlErrors = (errors) => ({ data: { errors } })
