import axios from "axios";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

export default async function getBigTableQuery(id, columns, includeTranslation) {
  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      data: {
        query: `
          query GetTableOneBigTableQuery($tableId: UUID!, $columns: [String], $includeTableTranslation: Boolean) {
            getTableOneBigTableQuery (tableId: $tableId, columns: $columns, includeTableTranslation: $includeTableTranslation)
          }
        `,
        variables: {
          tableId: id,
          columns,
          includeTableTranslation: includeTranslation === true || includeTranslation === "true"
        }
      }
    })
    const data = res.data.data.getTableOneBigTableQuery
    return data
  } catch (error) {
    console.error(error)
    return "err"
  }
}
