import {
  deleteCompetitionById,
  deleteCourseById,
  deleteJudgeById,
  deletePlayerById,
} from "@/lib/db/queries/queries"

export async function deleteById(
  req: Request,
  mode: string,
  afterDelete?: () => Promise<Record<string, unknown>>,
) {
  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return invalidIds()
  }

  if (typeof payload !== "object" || payload === null || !("id" in payload)) {
    return invalidIds()
  }
  const ids: unknown[] = Array.isArray(payload.id) ? payload.id : [payload.id]
  if (ids.length === 0 || !ids.every(isDatabaseId)) {
    return invalidIds()
  }

  try {
    await Promise.all([...new Set(ids)].map((id) => deleteMode(mode, id)))
    const extra = afterDelete ? await afterDelete() : {}
    return Response.json(
      { success: true, message: `${mode} deleted successfully.`, ...extra },
      { status: 200 },
    )
  } catch (error) {
    return Response.json(
      {
        success: false,
        message: `An error occurred while deleting the ${mode}.`,
        error,
      },
      { status: 500 },
    )
  }

  async function deleteMode(mode: string, id: number) {
    switch (mode) {
      case "competition":
        await deleteCompetitionById(id)
        break
      case "course":
        await deleteCourseById(id)
        break
      case "judge":
        await deleteJudgeById(id)
        break
      case "player":
        await deletePlayerById(id)
        break
      default:
        throw new Error(`Invalid mode: ${mode}`)
    }
  }
}

function isDatabaseId(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2147483647
  )
}

function invalidIds(): Response {
  return Response.json(
    { success: false, message: "Invalid id or id list." },
    { status: 400 },
  )
}
