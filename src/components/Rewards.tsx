import type { JournalAnswers } from '../types'

export const kinds = ['coins', 'gems', 'flowers', 'spoons'] as const
export type Kind = typeof kinds[number]
export const symbols = { coins: '🪙', gems: '💎', flowers: '🌸', spoons: '🥄' }

export function selected(a?: JournalAnswers): Kind {
  return kinds.find(k => k === a?.choice) ?? 'coins'
}

export function balance(a: JournalAnswers | undefined, k: Kind) {
  const n = Number(a?.[k])
  return Number.isSafeInteger(n) && n > 0 ? n : 0
}

export function countLabel(n: number, k: Kind) {
  return n + ' ' + (n === 1 ? k.slice(0, -1) : k)
}

export function RewardPicker({ answers, change }: { answers?: JournalAnswers; change: (patch: JournalAnswers) => void }) {
  return <fieldset className="reward-picker"><legend>Choose your focus reward</legend>
    {kinds.map(k => <button type="button" key={k} aria-pressed={selected(answers) === k} onClick={() => change({ choice: k })}>
      <span aria-hidden="true">{symbols[k]}</span>{k}
      <strong>{balance(answers, k)}</strong>
    </button>)}
  </fieldset>
}

function Stash({ kind, total }: { kind: Kind; total: number }) {
  return <g strokeLinejoin="round">
    <path fill="#75422d" stroke="#46253a" strokeWidth="4" d="M55 89V58Q55 31 82 31H198Q225 31 225 58V89Z"/>
    <path fill="#47243b" stroke="#f6b854" strokeWidth="6" d="M63 85V59Q63 40 83 40H197Q217 40 217 59V85Z"/>
    {Array.from({ length: Math.min(total, 30) }, (_, i) => {
      const row = Math.floor(i / 7)
      const x = 140 + [0,-1,1,-2,2,-3,3][i%7] * 22 + (row%2)*5
      return <g key={i} transform={'translate(' + x + ' ' + (87-row*13) + ') rotate(' + (i*19%40-20) + ')'}>
        {kind === 'coins' ? <>
          <circle r="12" fill="#ffda61" stroke="#b16220" strokeWidth="2"/>
          <circle r="8" fill="none" stroke="#ed9722" strokeWidth="2"/>
          <path d="M0-6 2-2 6 0 2 2 0 6-2 2-6 0-2-2Z" fill="#fff9b5"/>
        </> : <>
          <path d="M-14-4-7-11H7L14-4 0 12Z" fill={['#67e6ff','#bf94ff','#ff88bb'][i%3]} stroke="#493574" strokeWidth="2"/>
          <path d="M-14-4H14L0 12Z" fill="#493574" opacity=".35"/>
          <path d="M-6-4 0-11 6-4 0 12Z" fill="white" opacity=".6"/>
        </>}
      </g>
    })}
    <rect x="50" y="91" width="180" height="64" rx="9" fill="#ab5832" stroke="#47243b" strokeWidth="4"/>
    <path d="M53 116H227M53 137H227" stroke="#793a2a" strokeWidth="3"/>
    <path d="M75 93V153M205 93V153M50 97H230" stroke="#ffc35a" strokeWidth="10"/>
    <rect x="124" y="92" width="32" height="34" rx="6" fill="#ffda72" stroke="#793a2a" strokeWidth="3"/>
    <path d="M140 105v11" stroke="#47243b" strokeWidth="6" strokeLinecap="round"/>
  </g>
}

function Vase({ kind, count }: { kind: Kind; count: number }) {
  return <>
    {Array.from({ length: count }, (_, i) => {
      const x = 140 + [0,-34,34,-68,68,-17,17,-51,51,-85,85,-1][i]
      const y = [24,34,34,54,54,61,61,77,77,88,88,85][i]
      const flower = kind === 'flowers'
      return <g key={i}>
        <path d={'M140 144L' + x + ' ' + y} stroke={flower ? '#518254' : '#758599'} strokeWidth={flower ? 3 : 5} strokeLinecap="round"/>
        <g transform={'translate(' + x + ' ' + y + ') rotate(' + (x-140)*0.55 + ')'}>
          {flower ? <>
            {[0,72,144,216,288].map(angle => <ellipse key={angle} cy="-10" rx="7" ry="10" transform={'rotate(' + angle + ')'} fill={['#ff89af','#ffc470','#ac91ec','#fff2d1'][i%4]} stroke="#a04a71"/>)}
            <circle r="6" fill="#ffdc54" stroke="#b86a33"/>
          </> : <>
            <ellipse rx="10" ry="16" fill="#dce6f0" stroke="#637388" strokeWidth="2"/>
            <path d="M-5 6Q-10-6 0-11" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"/>
          </>}
        </g>
      </g>
    })}
    <path d="M108 99H172Q159 112 174 130Q182 146 164 161H116Q98 146 106 130Q121 112 108 99Z" fill="#87d6cd" stroke="#34666d" strokeWidth="3"/>
    <path d="M109 100H171M107 136Q140 149 173 136" fill="none" stroke="#fff5c7" strokeWidth="5"/>
    <path d="M120 116L116 130" stroke="white" strokeWidth="5" strokeLinecap="round" opacity=".7"/>
  </>
}

export function Collection({ answers, change }: { answers?: JournalAnswers; change: (patch: JournalAnswers) => void }) {
  const k = selected(answers)
  const total = balance(answers,k)
  const vase = k === 'flowers' || k === 'spoons'
  const field = k + 'Displayed'
  const limit = Math.min(12,total)
  const count = Math.min(limit,Math.max(0,Number(answers?.[field] ?? limit)))
  return <div className="collection">
    <h2>{vase ? k === 'flowers' ? 'My bouquet' : 'My spoon vase' : 'My treasure chest'}</h2>
    <svg aria-hidden="true" viewBox="0 0 280 180">
      <ellipse cx="140" cy="158" rx="105" ry="10" fill="currentColor" opacity=".09"/>
      {vase ? <Vase kind={k} count={count}/> : <Stash kind={k} total={total}/>}
    </svg>
    <strong>{countLabel(total,k)} collected</strong>
    {vase && total > 0 && <div className="vase-controls">
      <button aria-label="Remove one from vase" disabled={!count} onClick={() => change({ [field]: count-1 })}>−</button>
      <span>{count} in vase · {total-count} stored</span>
      <button aria-label="Add one to vase" disabled={count >= limit} onClick={() => change({ [field]: count+1 })}>+</button>
    </div>}
    <p>{vase ? 'Display up to 12 at a time. Moving an item back to storage keeps it in your collection.' : 'Each finished timer adds one treasure. Your balance keeps growing even when the chest looks full.'}</p>
    <RewardPicker answers={answers} change={change}/>
    <p>Your selection sets the reward for your next timer. Switching keeps all four collections.</p>
  </div>
}
