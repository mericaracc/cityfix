import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import useFetch from './useFetch'

test('a slow response cannot replace a different report', async () => {
  let finish!: (value: string) => void
  const slow = () => new Promise<string>(resolve => { finish = resolve })
  const current = async () => 'current'
  const { result, rerender } = renderHook(load => useFetch(load), { initialProps: slow })
  rerender(current)
  await waitFor(() => expect(result.current.data).toBe('current'))
  await act(async () => finish('previous'))
  expect(result.current.data).toBe('current')
})

test('an explicit retry clears the previous error and loads the result', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce('Ready')
  const { result, rerender } = renderHook(key => useFetch(load, key), { initialProps: 0 })
  await waitFor(() => expect(result.current.error).toBeTruthy())
  rerender(1)
  expect(result.current.error).toBe('')
  await waitFor(() => expect(result.current.data).toBe('Ready'))
  expect(load).toHaveBeenCalledTimes(2)
})

test('changing a report code clears the previous result and fetches once per code', async () => {
  const load = vi.fn(async (code: string) => code)
  const { result, rerender } = renderHook(code => useFetch(load, undefined, code), { initialProps: 'A' })
  await waitFor(() => expect(result.current.data).toBe('A'))
  rerender('B')
  expect(result.current.data).toBeNull()
  await waitFor(() => expect(result.current.data).toBe('B'))
  rerender('B')
  expect(load).toHaveBeenCalledTimes(2)
})
