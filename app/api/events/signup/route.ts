import type { NextRequest } from "next/server"
import { EventRepositoryImpl } from "@/features/events/data/repositories/eventRepositoryImpl"
import { EventApiClient } from "@/features/events/domain/api/EventApi"
import { EventSignUp } from "@/features/events/domain/usecases/EventSignUp"
import { recordPosterSignup } from "@/features/analytics/data/posterAnalyticsRepository"

const repo = new EventRepositoryImpl( new EventApiClient());

export async function POST(request: NextRequest): Promise<Response> {
	const body = await request.clone().json().catch(() => null)
	const response = await new EventSignUp(repo).execute(request)

	// The /q/ route sets qr_ref_<eventId> when someone arrives from a poster
	const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : ''
	const posterId = request.cookies.get(`qr_ref_${eventId}`)?.value
	if (response.ok && posterId) {
		await recordPosterSignup(posterId, eventId, request.cookies.get('qr_vid')?.value ?? '')
		.catch((error) => console.error('Failed to record poster signup:', error))
	}
	return response
}
