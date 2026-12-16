import axios from "axios";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

const PAGE_SIZE = 100
const MAX_DATASETS = 100
const HIDDEN_STATUS = ["under_review", "excluded"]

async function getViewedDatasetsPage(offset) {
  const res = await axios({
    url: API_URL,
    method: "POST",
    data: {
      query: `
      query GetViewedDatasets($first: Int!, $offset: Int!) {
        allDataset (pageViews_Gte: 1, first: $first, offset: $offset) {
          totalCount
          edges {
            node {
              _id
              pageViews
              status {
                slug
              }
            }
          }
        }
      }
      `,
      variables: { first: PAGE_SIZE, offset }
    }
  })

  const connection = res?.data?.data?.allDataset
  if (res?.data?.errors || !connection) {
    throw new Error(res?.data?.errors?.[0]?.message || "Empty allDataset response")
  }
  return connection
}

export async function getListDatasets() {
  try {
    const firstPage = await getViewedDatasetsPage(0)

    const offsets = []
    for (let offset = PAGE_SIZE; offset < firstPage.totalCount; offset += PAGE_SIZE) {
      offsets.push(offset)
    }
    const otherPages = await Promise.all(offsets.map(getViewedDatasetsPage))

    return [firstPage, ...otherPages]
      .flatMap((page) => page.edges.map((edge) => edge.node))
      .filter((node) => !HIDDEN_STATUS.includes(node.status?.slug))
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, MAX_DATASETS)
      .map((node) => node._id)
  } catch (error) {
    console.error("Error fetching datasets:", error)
    return []
  }
}

export default async function handler(req, res) {
  const result = await getListDatasets();
  if (!res) {
    return result;
  }
  if (result.length === 0) {
    return res.status(500).json({ error: "An error occurred", success: false });
  }
  return res.status(200).json({ resource: result, success: true });
}
