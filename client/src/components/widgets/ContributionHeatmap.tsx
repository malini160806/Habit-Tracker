import { format, parseISO } from 'date-fns'

export function ContributionHeatmap({ data, color = '91, 206, 170' }: { data: { date: string; count: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.count))
  const weeks: { date: string; count: number }[][] = []
  for (let i = 0; i < data.length; i += 7) weeks.push(data.slice(i, i + 7))

  return (
    <div className="flex gap-1 overflow-x-auto pb-1">
      {weeks.map((week, wi) => (
        <div key={wi} className="flex flex-col gap-1">
          {week.map((d) => {
            const opacity = d.count === 0 ? 0.08 : 0.25 + (d.count / max) * 0.75
            return (
              <div
                key={d.date}
                title={`${format(parseISO(d.date), 'd MMM yyyy')}: ${d.count}`}
                className="h-3 w-3 rounded-[3px]"
                style={{ background: `rgba(${color}, ${opacity})` }}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
