import { describe, expect, mock, test } from "bun:test"
import { NextRequest } from "next/server"

const queries = await import("@/lib/db/queries/queries")
const inserts = await import("@/lib/db/queries/insert")
const createCourse = mock(
  async (_data: Parameters<typeof inserts.createCourse>[0]) => [],
)
mock.module("@/lib/db/queries/queries", () => ({
  ...queries,
  getCourseByName: async () => undefined,
}))
mock.module("@/lib/db/queries/insert", () => ({
  ...inserts,
  createCourse,
}))

const { POST } = await import("@/app/api/course/route")

async function save(field: string, mission: string) {
  createCourse.mockClear()
  const response = await POST(
    new NextRequest("http://localhost/api/course", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "test", field, mission, point: "0;0;0" }),
    }),
  )
  expect(response.status).toBe(200)
  expect(createCourse).toHaveBeenCalledTimes(1)
  return createCourse.mock.calls[0][0]
}

describe("course configuration flags", () => {
  test("missing start direction is not a configured course", async () => {
    const course = await save("start,route,goal", "null;r;mf;2")
    expect(course.fieldValid).toBe(true)
    expect(course.missionValid).toBe(false)
    expect(course.isConfigured).toBe(false)
  })

  test("isolated panels are not a configured field", async () => {
    const course = await save("start,route,goal,null,route", "r;r;mf;2")
    expect(course.fieldValid).toBe(false)
    expect(course.isConfigured).toBe(false)
  })

  test("valid connected course is configured", async () => {
    const course = await save("start,route,goal", "r;r;mf;2")
    expect(course.fieldValid).toBe(true)
    expect(course.missionValid).toBe(true)
    expect(course.isConfigured).toBe(true)
  })
})
