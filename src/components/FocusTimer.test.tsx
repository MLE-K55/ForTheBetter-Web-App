// @vitest-environment jsdom
import { StrictMode, useState } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { SavedEntry } from '../types'
import FocusTimer from './FocusTimer'

const save = vi.fn()
function Timer({ initial }: { initial?: SavedEntry }) {
  const [entry, setEntry] = useState(initial)
  const [setup, setSetup] = useState(!initial)
  return <FocusTimer entry={entry} setup={setup} close={() => setSetup(false)}
    save={value => { save(value); setEntry(value) }} />
}
beforeEach(() => {
  vi.useFakeTimers()
  save.mockClear()
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})
afterEach(() => { cleanup(); vi.useRealTimers() })

it('rejects zero, runs for one minute and pays once after reopening', () => {
  const view = render(<Timer />)
  const start = screen.getByText('Start timer')
  const minutes = screen.getByLabelText('Minutes')
  fireEvent.change(minutes, { target: { value: '0' } })
  fireEvent.click(start)
  expect(save).not.toHaveBeenCalled()
  fireEvent.change(minutes, { target: { value: '1' } })
  fireEvent.click(start)
  expect(screen.getByRole('dialog', { name: 'Focus session' })).toBeTruthy()
  act(() => vi.advanceTimersByTime(59000))
  expect(save).toHaveBeenCalledTimes(1)
  view.unmount()
  act(() => vi.advanceTimersByTime(2000))
  render(<StrictMode><Timer initial={save.mock.calls[0][0]} /></StrictMode>)
  expect(screen.getByText('Time’s up!')).toBeTruthy()
  act(() => vi.advanceTimersByTime(60000))
  expect(save).toHaveBeenCalledTimes(2)
  expect(save.mock.calls[1][0].answers).toEqual({ end: 0, coins: 1 })
})

it('caps at ten hours and gives no coin for stopping early', () => {
  render(<Timer />)
  fireEvent.change(screen.getByLabelText('Hours'), { target: { value: '10' } })
  fireEvent.click(screen.getByText('Start timer'))
  expect(save.mock.calls[0][0].answers.end).toBe(Date.now() + 36000000)
  fireEvent.click(screen.getByLabelText('Show remaining time and controls'))
  expect(screen.getByText('10:00:00')).toBeTruthy()
  fireEvent.click(screen.getByText('End early without a coin'))
  act(() => vi.advanceTimersByTime(36000000))
  expect(save.mock.calls[1][0].answers).toEqual({ end: 0, coins: 0 })
  expect(screen.queryByRole('dialog')).toBeNull()
})
