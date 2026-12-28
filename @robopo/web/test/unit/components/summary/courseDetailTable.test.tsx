import { afterEach, describe, expect, mock, spyOn, test } from "bun:test"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { CourseDetailTable } from "@/components/summary/courseDetailTable"

afterEach(() => {
  cleanup()
  mock.restore()
})

describe("CourseDetailTable", () => {
  test("retries only the failed challenge after a partial save", async () => {
    const fetchMock = spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
    const alertMock = spyOn(globalThis, "alert").mockImplementation(() => {})
    const onDataChange = mock(() => {})
    render(
      <CourseDetailTable
        courseId={1}
        missionPair={[]}
        point={[0, 10]}
        resultArray={[
          { id: 10, firstResult: 1, retryResult: null, detail: null },
          { id: 20, firstResult: 2, retryResult: null, detail: null },
        ]}
        isEditing={true}
        onDataChange={onDataChange}
      />,
    )
    const inputs = screen.getAllByRole("spinbutton")
    fireEvent.change(inputs[0], { target: { value: "3" } })
    fireEvent.change(inputs[1], { target: { value: "4" } })
    fireEvent.click(screen.getByRole("button", { name: "保存" }))
    await waitFor(() => expect(alertMock).toHaveBeenCalledTimes(1))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(onDataChange).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole("button", { name: "保存" }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).toEqual({
      id: 20,
      firstResult: 4,
    })
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "保存" })).toBeNull(),
    )
    expect(onDataChange).toHaveBeenCalledTimes(2)
  })
})
