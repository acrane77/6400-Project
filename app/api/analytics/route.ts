import { requireAuth } from '@/core/auth'
import { getPosterAnalytics, getPosterSummaries } from '@/features/analytics/data/posterAnalyticsRepository'
import {
    getPosterAnalytics as getSamplePosterAnalytics,
    getPosterSummaries as getSamplePosterSummaries,
} from '@/features/analytics/data/sampleAnalytics'

export async function GET(request: Request): Promise<Response> {
	const auth = await requireAuth(request)
	if (auth instanceof Response) return auth

	const posterId = new URL(request.url).searchParams.get('posterId')
	try {
		if (!posterId) {
			const [real, sample] = await Promise.all([getPosterSummaries(auth.uid), getSamplePosterSummaries()])
			const labelled = sample.map((poster) => ({ ...poster, label: `${poster.label} (sample)` }))
			return Response.json({ success: true, body: [...real, ...labelled] })
	}

	const poster = (await getSamplePosterAnalytics(posterId)) ?? (await getPosterAnalytics(posterId, auth.uid))
	return poster ? Response.json({ success: true, body: poster }) : Response.json({ success: false, error: 'Poster not found' }, { status: 404 })
    }
    catch (error) {
        console.error(error)
        return Response.json({ success: false, error: 'Failed to load analytics' }, { status: 500 })
    }
}
