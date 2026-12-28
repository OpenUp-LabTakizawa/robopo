import { afterAll, describe, expect, mock, test } from "bun:test"

// Mock only delete query functions, preserving all other exports
const originalModule = await import("@/lib/db/queries/queries")

const mockDeletePlayer = mock((_id: number) =>
  Promise.resolve([{ deletedId: 1 }]),
)
const mockDeleteJudge = mock(() => Promise.resolve([{ deletedId: 1 }]))
const mockDeleteCourse = mock(() => Promise.resolve([{ deletedId: 1 }]))
const mockDeleteCompetition = mock(() => Promise.resolve([{ deletedId: 1 }]))

mock.module("@/lib/db/queries/queries", () => ({
  ...originalModule,
  deletePlayerById: mockDeletePlayer,
  deleteJudgeById: mockDeleteJudge,
  deleteCourseById: mockDeleteCourse,
  deleteCompetitionById: mockDeleteCompetition,
}))

const { deleteById } = await import("@/app/api/delete")

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/test", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

afterAll(() => {
  mockDeletePlayer.mockRestore()
  mockDeleteJudge.mockRestore()
  mockDeleteCourse.mockRestore()
  mockDeleteCompetition.mockRestore()
})

describe("deleteById", () => {
  test("deletes player by single id", async () => {
    const res = await deleteById(jsonRequest({ id: 1 }), "player")
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(mockDeletePlayer).toHaveBeenCalledWith(1)
  })

  test("deletes judge by single id", async () => {
    const res = await deleteById(jsonRequest({ id: 2 }), "judge")
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(mockDeleteJudge).toHaveBeenCalledWith(2)
  })

  test("deletes course by single id", async () => {
    const res = await deleteById(jsonRequest({ id: 3 }), "course")
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(mockDeleteCourse).toHaveBeenCalledWith(3)
  })

  test("deletes competition by single id", async () => {
    const res = await deleteById(jsonRequest({ id: 4 }), "competition")
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(mockDeleteCompetition).toHaveBeenCalledWith(4)
  })

  test("deletes multiple ids with array", async () => {
    const res = await deleteById(jsonRequest({ id: [10, 20] }), "player")
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(mockDeletePlayer).toHaveBeenCalledWith(10)
    expect(mockDeletePlayer).toHaveBeenCalledWith(20)
  })

  test("rejects invalid id lists before issuing any delete", async () => {
    for (const body of [
      null,
      {},
      { id: [] },
      { id: "1" },
      { id: [1, -2] },
      { id: [1, 2.5] },
      { id: 2147483648 },
    ]) {
      mockDeletePlayer.mockClear()
      const afterDelete = mock(async () => ({}))
      const res = await deleteById(jsonRequest(body), "player", afterDelete)
      expect(res.status).toBe(400)
      expect(mockDeletePlayer).not.toHaveBeenCalled()
      expect(afterDelete).not.toHaveBeenCalled()
    }
  })

  test("rejects malformed JSON without a database call", async () => {
    mockDeletePlayer.mockClear()
    const req = new Request("http://localhost/api/test", {
      method: "DELETE",
      body: "{",
    })
    const res = await deleteById(req, "player")
    expect(res.status).toBe(400)
    expect(mockDeletePlayer).not.toHaveBeenCalled()
  })

  test("deduplicates ids before deleting", async () => {
    mockDeletePlayer.mockClear()
    const res = await deleteById(jsonRequest({ id: [1, 1, 2] }), "player")
    expect(res.status).toBe(200)
    expect(mockDeletePlayer.mock.calls).toEqual([[1], [2]])
  })

  test("includes afterDelete result in response", async () => {
    const afterDelete = async () => ({
      newList: { competitions: [{ id: 1, name: "test" }] },
    })
    const res = await deleteById(
      jsonRequest({ id: 5 }),
      "competition",
      afterDelete,
    )
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.newList).toEqual({ competitions: [{ id: 1, name: "test" }] })
  })

  test("does not include extra fields without afterDelete", async () => {
    const res = await deleteById(jsonRequest({ id: 6 }), "player")
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.newList).toBeUndefined()
  })

  test("returns 500 for invalid mode", async () => {
    const res = await deleteById(jsonRequest({ id: 1 }), "invalid")
    const body = await res.json()
    expect(res.status).toBe(500)
    expect(body.success).toBe(false)
  })

  test("returns 500 when delete throws", async () => {
    mockDeletePlayer.mockImplementationOnce(() =>
      Promise.reject(new Error("DB error")),
    )
    const res = await deleteById(jsonRequest({ id: 99 }), "player")
    const body = await res.json()
    expect(res.status).toBe(500)
    expect(body.success).toBe(false)
  })
})
