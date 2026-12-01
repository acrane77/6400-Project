import APIFetch from '@/core/APIFetch'
import type { CreatePosterRequest, Poster } from '../../data/models/poster'
import { useEffect, useState } from 'react'
import { useAccount } from '@/features/Account/presentation/contexts/AccountContext'
import type { PosterAnalytics } from '../../data/models/posterAnalytics'

async function readBody<T>(response: Response, fallbackError: string): Promise<T> {
	const result = await response.json().catch(() => null)
	if (!response.ok) throw new Error(result?.error || fallbackError) 
	
	return result.body as T
}

export async function getPostersAPI(eventId: string): Promise<Poster[]> {
	const response = await APIFetch('GET', `/api/events/${encodeURIComponent(eventId)}/posters`, {})
	return readBody<Poster[]>(response, 'Could not load posters.')
}

export async function createPosterAPI(eventId: string, input: CreatePosterRequest): Promise<Poster> {
	const response = await APIFetch('POST', `/api/events/${encodeURIComponent(eventId)}/posters`, input)
	return readBody<Poster>(response, 'Could not create the poster.')
}

export function useAnalytics<T = PosterAnalytics[]>(query = '') {
    const { user } = useAccount()
	const [data, setData] = useState<T | null>(null)
	const [error, setError] = useState('')

	useEffect(() => {
		if (!user) return
		APIFetch('GET', `/api/analytics${query}`, {}).then((response) => readBody<T>(response, 'Could not load analytics.')).then(setData, (err: Error) => setError(err.message))
	}, [query, user])

	return { data, error }
}
