import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Coins, Timer } from 'lucide-react'
import type { SavedEntry } from '../types'
import './FocusTimer.css'

export function TimerButton({ coins, open }: { coins: number; open: () => void }) {
  return <button className="timer-launch" onClick={open}>
    <Timer size={20} /> Focus timer
    <span><Coins size={18} /> {coins} {coins === 1 ? 'coin' : 'coins'}</span>
  </button>
}

export default function FocusTimer({ entry, setup, close, save }: {
  entry?: SavedEntry
  setup: boolean
  close: () => void
  save: (entry: SavedEntry) => void
}) {
  const [hours, setHours] = useState(0)
  const [minutes, setMinutes] = useState(25)
  const [visible, setVisible] = useState(false)
  const [reward, setReward] = useState(false)
  const [now, setNow] = useState(Date.now)
  const dialog = useRef<HTMLDialogElement>(null)
  const settled = useRef(0)
  const end = Number(entry?.answers.end || 0)
  const coins = Number(entry?.answers.coins || 0)
  const duration = hours * 60 + minutes
  const open = setup || !!end || reward

  useEffect(() => {
    const node = dialog.current!
    if (!open) return
    node.showModal()
    return () => node.close()
  }, [open])

  useEffect(() => {
    if (!end) return
    function tick() {
      const time = Date.now()
      setNow(time)
      if (time < end || settled.current === end) return
      settled.current = end
      save({ answers: { coins: coins + 1, end: 0 }, completed: false, updatedAt: new Date(time).toISOString() })
      setReward(true)
    }
    tick()
    const interval = window.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
    }
  }, [end, coins, save])

  useEffect(() => {
    if (!visible) return
    const timeout = setTimeout(() => setVisible(false), 8000)
    return () => clearTimeout(timeout)
  }, [visible])

  function start() {
    if (duration < 1 || duration > 600) return
    const time = Date.now()
    settled.current = 0
    setNow(time)
    setVisible(false)
    save({ answers: { coins, end: time + duration * 60000 }, completed: false, updatedAt: new Date(time).toISOString() })
    close()
  }

  function stop() {
    if (Date.now() >= end) return
    settled.current = end
    save({ answers: { coins, end: 0 }, completed: false, updatedAt: new Date().toISOString() })
    setVisible(false)
  }

  const seconds = Math.max(0, Math.ceil((end - now) / 1000))
  const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':')
  return <dialog ref={dialog} className={end ? 'timer-dialog blackout' : 'timer-dialog'}
    aria-label={end ? 'Focus session' : reward ? 'Time’s up' : 'Set focus timer'}
    onCancel={event => {
      event.preventDefault()
      if (end) setVisible(v => !v)
      else { setReward(false); close() }
    }}>
    {end ? visible ? <div className="timer-controls">
      <span>Time remaining</span><strong role="timer">{clock}</strong>
      <button onClick={() => setVisible(false)}>Return to black screen</button>
      <button onClick={stop}>End early without a coin</button>
    </div> : <button className="timer-wake" aria-label="Show remaining time and controls" onClick={() => setVisible(true)} />
    : reward ? <div className="timer-reward">
      <div className="confetti" aria-hidden="true">{Array.from({length: 40}, (_, i) =>
        <i key={i} style={{ left: (i * 37 % 100) + '%', animationDelay: (i % 9) * 65 + 'ms', '--drift': (i % 7 - 3) * 12 + 'px' } as CSSProperties} />)}</div>
      <Coins size={52} /><h2>Time’s up!</h2>
      <p>You earned <b>1 coin</b> for finishing your focus session.</p>
      <p>Balance <b>{coins} {coins === 1 ? 'coin' : 'coins'}</b></p>
      <button className="primary" onClick={() => setReward(false)}>Done</button>
    </div> : <>
      <span className="kicker"><Timer size={18} /> Daily tasks</span>
      <h2>Set a focus timer</h2>
      <div className="timer-duration">
        <label>Hours<select value={hours} onChange={e => {
          setHours(+e.target.value)
          if (+e.target.value === 10) setMinutes(0)
        }}>{Array.from({length: 11}, (_, i) => <option key={i}>{i}</option>)}</select></label>
        <label>Minutes<select disabled={hours === 10} value={minutes} onChange={e => setMinutes(+e.target.value)}>
          {Array.from({length: 60}, (_, i) => <option key={i}>{i}</option>)}
        </select></label>
      </div>
      <p>Choose 1 minute to 10 hours. The screen will go black. Tap anywhere to check the time or stop early.</p>
      <p>Finish the timer to earn <b>1 coin</b>.</p>
      <div className="page-actions"><button className="secondary" onClick={close}>Cancel</button>
        <button className="primary" disabled={!duration} onClick={start}>Start timer</button></div>
    </>}
  </dialog>
}
