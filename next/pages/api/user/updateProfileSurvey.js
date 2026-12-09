import axios from "axios";
import { accountIdLiteral } from "../../../lib/accountId";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

async function updateProfileSurvey({
  id,
  workArea,
  workRole,
  workSize,
  workDataTool,
  workGoal,
  discoveryMethod,
  availableForResearch
}, token, skip
) {
  const input = skip === "true"
    ? {
        availableForResearch: "NO",
        workArea: null,
        workRole: null,
        workSize: null,
        workDataTool: "NONE",
        workGoal: null,
        discoveryMethod: null
      }
    : {
        workArea,
        workRole,
        workSize,
        workDataTool,
        workGoal,
        discoveryMethod,
        availableForResearch
      }

  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      data: {
        query: `
          mutation UpdateProfileSurvey(
            $workArea: String
            $workRole: String
            $workSize: String
            $workDataTool: String
            $workGoal: String
            $discoveryMethod: String
            $availableForResearch: String
          ) {
            CreateUpdateAccount (input: {
              id: ${accountIdLiteral(id)}
              workArea: $workArea
              workRole: $workRole
              workSize: $workSize
              workDataTool: $workDataTool
              workGoal: $workGoal
              discoveryMethod: $discoveryMethod
              availableForResearch: $availableForResearch
            }) {
              errors {
                field,
                messages
              }
            }
          }`,
        variables: input
      }
    })

    const data = res?.data?.data?.CreateUpdateAccount
    return data
  } catch (error) {
    console.error(error)
    return "err"
  }
}

export default async function handler(req, res) {
  const token = req.cookies.token

  const { p, f, l, i, t, g, d, e, s} = req.query

  const object = {
    id:atob(p),
    workArea:atob(f),
    workRole:atob(l),
    workSize:atob(i),
    workDataTool:atob(t),
    workGoal:atob(g),
    discoveryMethod:atob(d),
    availableForResearch:atob(e),
  }

  const result = await updateProfileSurvey(object, token, s)

  if(!result || result === "err") return res.status(500).json({errors: "err"})
  if(result.errors?.length > 0) return res.status(500).json({errors: result.errors})
  res.status(200).json(result)
}
