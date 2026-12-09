import { vi } from "vitest"
import axios from "axios"
import getTable from "../../../pages/api/tables/getTable"
import getDictionaryTable from "../../../pages/api/tables/getDictionaryTable"
import getSpatialCoverage from "../../../pages/api/datasets/getSpatialCoverage"
import getBigTableQuery from "../../../pages/api/tables/getBigTableQuery"
import { createMocks, b64, gqlResponse } from "../helpers"

vi.mock("axios")

const TABLE_ID = "9a2368e4-2fa6-4b42-88b7-026aa048f5ab"

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/tables/getTable", () => {
  it("manda o id em variables e usa o idioma pedido nos nomes de campo", async () => {
    axios.mockResolvedValue(gqlResponse({ allTable: { edges: [{ node: { _id: TABLE_ID } }] } }))
    const { req, res } = createMocks({ query: { id: TABLE_ID, locale: "en" } })

    await getTable(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ id: TABLE_ID })
    expect(query).toContain("allTable (id: $id)")
    expect(query).toContain("nameEn")
    expect(query).not.toContain(TABLE_ID)
    expect(res.statusCode).toBe(200)
  })

  it("idioma desconhecido cai no português, sem entrar na query", async () => {
    axios.mockResolvedValue(gqlResponse({ allTable: { edges: [] } }))
    const { req, res } = createMocks({ query: { id: TABLE_ID, locale: "pt } allAccount {" } })

    await getTable(req, res)

    const { query } = axios.mock.calls[0][0].data
    expect(query).toContain("namePt")
    expect(query).not.toContain("allAccount")
  })
})

describe("GET /api/tables/getDictionaryTable", () => {
  it("manda id e slug em variables", async () => {
    axios.mockResolvedValue({ data: { data: { allDataset: { edges: [{ node: { tables: { edges: [{ node: { _id: "t" } }] } } }] } } } })
    const { req, res } = createMocks({ query: { p: b64(TABLE_ID) } })

    await getDictionaryTable(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ id: TABLE_ID, slug: "dicionario" })
    expect(query).toContain("tables (slug: $slug)")
    expect(query).not.toContain("dicionario")
  })
})

describe("GET /api/datasets/getSpatialCoverage", () => {
  it("manda o id em variables e lê o campo do idioma", async () => {
    axios.mockResolvedValue(gqlResponse({ allDataset: { edges: [{ node: { spatialCoverageNameEs: "Brasil" } }] } }))
    const { req, res } = createMocks({ query: { id: TABLE_ID, locale: "es" } })

    await getSpatialCoverage(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ id: TABLE_ID })
    expect(res.body).toEqual({ spatialCoverage: "Brasil" })
  })
})

describe("getBigTableQuery", () => {
  it("manda tabela, colunas e tradução em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ getTableOneBigTableQuery: "SELECT 1" }))

    const result = await getBigTableQuery(TABLE_ID, ['ano', 'col"x'], true)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ tableId: TABLE_ID, columns: ["ano", 'col"x'], includeTableTranslation: true })
    expect(query).not.toContain("ano")
    expect(result).toBe("SELECT 1")
  })
})
