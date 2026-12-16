import { useEffect, useState } from 'react'

function getChristmasTimeLeft() {
  const now = new Date()
  const year = now.getFullYear()
  const christmasStart = new Date(year, 11, 25, 0, 0, 0, 0)
  const christmasEnd = new Date(year, 11, 26, 0, 0, 0, 0)

  if (now >= christmasStart && now < christmasEnd) {
    return {
      isChristmasDay: true,
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
    }
  }

  const target =
    now >= christmasEnd
      ? new Date(year + 1, 11, 25, 0, 0, 0, 0)
      : christmasStart

  const totalSecs = Math.max(0, Math.floor((target - now) / 1000))
  const days = Math.floor(totalSecs / 86400)
  const hours = Math.floor((totalSecs % 86400) / 3600)
  const minutes = Math.floor((totalSecs % 3600) / 60)
  const seconds = totalSecs % 60

  return {
    isChristmasDay: false,
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  }
}

const BLOCK_THEMES = [
  'bg-[#F8B2CB]/35 text-zinc-950',
  'bg-[#F58853]/20 text-zinc-950',
  'bg-zinc-100 text-zinc-950',
  'bg-zinc-950 text-white',
]

export default function ChristmasCountdown() {
  const [time, setTime] = useState(getChristmasTimeLeft)

  useEffect(() => {
    setTime(getChristmasTimeLeft())
    const interval = setInterval(() => {
      setTime(getChristmasTimeLeft())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const units = [
    { value: time.days, label: 'Days' },
    { value: time.hours, label: 'Hrs' },
    { value: time.minutes, label: 'Min' },
    { value: time.seconds, label: 'Sec' },
  ]

  const labelTitle = time.isChristmasDay ? 'Merry Christmas' : 'Until Christmas'

  return (
    <div className="flex flex-col items-center gap-3.5 select-none w-full max-w-[420px]">
      <div className="flex items-center gap-2">
        <span
          data-swarm-pop
          data-swarm-beat="0"
          className="w-1.5 h-1.5 rounded-full bg-[#F8B2CB]"
        />
        <span
          data-swarm-text
          data-swarm-beat="0.1"
          className="text-[11px] font-semibold tracking-[0.26em] uppercase text-zinc-400"
        >
          {labelTitle}
        </span>
      </div>

      <div className="w-full grid grid-cols-4 gap-2.5 sm:gap-3.5 tabular-nums">
        {units.map((u, idx) => {
          const tones = ['pink', 'orange', 'blue', 'purple']
          const beat = (0.2 + idx * 0.18).toFixed(2)
          return (
            <div
              key={u.label}
              data-swarm-box="card"
              data-swarm-shade="#E6E7EC"
              data-swarm-hold="0.28"
              data-swarm-beat={beat}
              data-swarm-tone={tones[idx]}
              className={`py-3.5 sm:py-4 px-2.5 rounded-2xl flex flex-col items-center justify-center ${BLOCK_THEMES[idx]}`}
            >
              <div
                data-swarm-quiet
                data-swarm-beat={(0.42 + idx * 0.18).toFixed(2)}
                className="flex flex-col items-center"
              >
                <span className="text-2xl sm:text-[30px] font-extrabold leading-none tracking-tight">
                  {u.value}
                </span>
                <span
                  className={`mt-1.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] ${
                    idx === units.length - 1 ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  {u.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
