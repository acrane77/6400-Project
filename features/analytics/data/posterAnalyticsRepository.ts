import { adminDb } from '@/lib/firebaseAdmin'
import type { DailyStats, PosterAnalytics } from './models/posterAnalytics'
import type { Poster } from './models/poster'
import { hasAccessToEvent, listPosters } from './posterRepository'

const TZ = 'America/St_Johns'
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })
const hourOf = (iso: string) => Number(new Date(iso).toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }))
const nextDay = (ymd: string) => new Date(Date.parse(`${ymd}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)

async function hits(collection: string, posterId: string, timeField: string) {
	const snap = await adminDb.collection(collection).where('posterId', '==', posterId).get()
	return snap.docs.map((doc) => {
		const time = String(doc.get(timeField) ?? '')
        return { visitorId: String(doc.get('visitorId') ?? ''), time, day: dayOf(time) }
    })
}

async function buildAnalytics(poster: Poster): Promise<PosterAnalytics> {
    const [event, scans, signups] = await Promise.all([
        adminDb.collection('events').doc(poster.eventId).get(),
        hits('posterScans', poster.id, 'scanTime'),
        hits('posterSignups', poster.id, 'signupTime'),
    ])

    const days: string[] = []
    const today = dayOf(new Date().toISOString())
    for (let day = dayOf(poster.createdAt); day <= today; day = nextDay(day)) days.push(day)
    const daily: DailyStats[] = days.map((date) => {
        const dayScans = scans.filter((s) => s.day === date)
        return {
            date,
            scans: dayScans.length,
            unique: new Set(dayScans.map((s) => s.visitorId)).size,
            signups: signups.filter((s) => s.day === date).length,
        }
    })

    const hourly = Array<number>(24).fill(0)
    scans.forEach((s) => hourly[hourOf(s.time)]++)

    const unique = new Set(scans.map((s) => s.visitorId)).size
    return {
		id: poster.id,
		label: poster.label,
		location: poster.location,
		eventTitle: String(event.get('title') ?? ''),
		eventDate: String(event.get('eventDate') ?? ''),
		postedOn: days[0] ?? today,
		totals: { scans: scans.length, unique, signups: signups.length, conversion: unique ? signups.length / unique : 0 },
		dailyScans: daily.map((d) => d.scans),
		daily,
		hourly,
		tracking: `/q/${poster.id}`,
	}
}

// All posters for events the user owns or co-organizes
export async function getPosterSummaries(uid: string): Promise<PosterAnalytics[]> {
	const events = adminDb.collection('events')
	const [owned, organized] = await Promise.all([
		events.where('ownerId', '==', uid).get(),
		events.where('organizerIds', 'array-contains', uid).get(),
	])
	const eventIds = [...new Set([...owned.docs, ...organized.docs].map((doc) => doc.id))]
	const posters = (await Promise.all(eventIds.map(listPosters))).flat()
	const analytics = await Promise.all(posters.map(buildAnalytics))
	return analytics.sort((a, b) => b.totals.scans - a.totals.scans)
}

export async function getPosterAnalytics(posterId: string, uid: string): Promise<PosterAnalytics | null> {
	const doc = await adminDb.collection('posters').doc(posterId).get()
	if (!doc.exists) return null
	if (await hasAccessToEvent(String(doc.get('eventId')), uid) !== 'organizer') return null
	return buildAnalytics({ id: doc.id, ...doc.data() } as Poster)
}

export async function recordPosterSignup(posterId: string, eventId: string, visitorId: string): Promise<void> {
	await adminDb.collection('posterSignups').add({ posterId, eventId, visitorId, signupTime: new Date().toISOString() })
}
