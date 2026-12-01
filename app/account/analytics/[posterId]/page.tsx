'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import MatrixDisplay from '@/app/events/invite/qr_code/MatrixDisplay'
import { generate } from '@/app/events/invite/qr_code/qrcode'
import type { PosterAnalytics } from '@/features/analytics/data/models/posterAnalytics'
import { useAnalytics } from '@/features/analytics/presentation/api/posterApi'
import { StatTile } from '@/features/analytics/presentation/components/StatTile'
import { ColumnChart, type Column } from '@/features/analytics/presentation/components/ColumnChart'
import { FunnelBars } from '@/features/analytics/presentation/components/FunnelBars'
import {
  formatCount,
  formatEventDate,
  formatHour,
  formatLongDate,
  formatPercent,
  formatShortDate,
} from '@/features/analytics/presentation/format'

export default function PosterAnalyticsPage() {
  const { posterId } = useParams<{ posterId: string }>()
  const { data: poster, error } = useAnalytics<PosterAnalytics>(`?posterId=${encodeURIComponent(posterId)}`)
  if (error) return <p className="p-6 text-destructive">{error}</p>
  if (!poster) return <p className="p-6">Loading analytics...</p>


  const { totals } = poster
  const scansLastWeek = poster.daily.slice(-7).reduce((sum, d) => sum + d.scans, 0)
  const qrMatrix = generate(`${window.location.origin}${poster.tracking}`)
  const busiestHour = poster.hourly.indexOf(Math.max(...poster.hourly))

  const dailyColumns: Column[] = poster.daily.map((d) => ({
    key: d.date,
    tick: formatShortDate(d.date),
    label: formatLongDate(d.date),
    value: d.scans,
  }))
  const hourlyColumns: Column[] = poster.hourly.map((scans, hour) => ({
    key: String(hour),
    tick: formatHour(hour),
    label: `${formatHour(hour)} – ${formatHour((hour + 1) % 24)}`,
    value: scans,
  }))

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Link href="/account/analytics" className="text-sm text-primary hover:underline">
        ← All posters
      </Link>

      <div className="mt-4 mb-8 flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">{poster.label}</h1>
          <p className="mt-2 text-muted-foreground">
            {poster.eventTitle} · {formatEventDate(poster.eventDate)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {poster.location} · posted {formatShortDate(poster.postedOn)} ({poster.daily.length} days)
          </p>
		</div>
		<div className="flex w-40 flex-col items-center gap-2 text-center">
		  <div className="size-32 overflow-hidden rounded-lg">
		    {qrMatrix && <MatrixDisplay matrix={qrMatrix} border={4} />}
		  </div>
		  <code className="break-all text-xs text-muted-foreground">{poster.tracking}</code>
        </div>
	  </div>
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Total scans" value={formatCount(totals.scans)} hint={`${formatCount(scansLastWeek)} in the last 7 days`} />
        <StatTile
          label="Unique scanners"
          value={formatCount(totals.unique)}
          hint={`${formatPercent(totals.scans ? totals.unique / totals.scans : 0)} of scans`}
        />
        <StatTile label="Signups" value={formatCount(totals.signups)} hint="After scanning this poster" />
        <StatTile label="Conversion rate" value={formatPercent(totals.conversion)} hint="Signups ÷ unique scanners" />
      </div>

      <div className="space-y-6">
        <ColumnChart
          title="Scans per day"
          description="Every scan of this poster's QR code since it went up."
          unit="scans"
          categoryLabel="Day"
          columns={dailyColumns}
          tickEvery={Math.max(1, Math.ceil(dailyColumns.length / 6))}
        />

        <ColumnChart
          title="Scans by time of day"
          description={`Busiest around ${formatHour(busiestHour)}, so that's when the most people walk past.`}
          unit="scans"
          categoryLabel="Hour"
          columns={hourlyColumns}
          tickEvery={3}
        />

        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">From scan to signup</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Percentages are relative to the step above.
          </p>
          <FunnelBars
            stages={[
              { label: 'Scans', value: totals.scans },
              { label: 'Unique scanners', value: totals.unique },
              { label: 'Signed up', value: totals.signups },
            ]}
          />
        </section>
      </div>
    </main>
  )
}
