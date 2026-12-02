type CalendarEventInput = {
  title: string
  eventDate: string
  description?: string
  location?: string
}

function toFloatingTime(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, '')
}

export function buildLocation(event: {
  locationDetails?: string | null
  room?: string | null
  address?: string | null
  atMun?: boolean | null
}) {
  return [event.locationDetails, event.room, event.address, event.atMun ? 'Memorial University' : null]
    .filter(Boolean)
    .join(' · ')
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string | null {
  const start = new Date(event.eventDate)
  if (Number.isNaN(start.getTime())) return null

  const end = new Date(start.getTime() + 60 * 60_000)

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toFloatingTime(start)}/${toFloatingTime(end)}`,
    details: event.description ?? '',
    location: event.location ?? '',
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}