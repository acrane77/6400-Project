import { requireAuth } from '@/core/auth'
import { adminAuth, adminDb } from '@/lib/firebaseAdmin'
import { isRole, type Role } from '@/features/Account/data/models/roles'

export async function POST(request: Request): Promise<Response> {
	const auth = await requireAuth(request)
	if (auth instanceof Response) return auth

	const input = await request.json().catch(() => ({}))
	try {
		const record = await adminAuth.getUser(auth.uid)
		const existingRole = record.customClaims?.role
		const role: Role = isRole(existingRole) ? existingRole : 'PARTICIPANT'
		
		if (existingRole !== role) {
			await adminAuth.setCustomUserClaims(auth.uid, { ...record.customClaims, role })
		}

		const username = (typeof input?.username === 'string' ? input.username : record.displayName ?? '').trim()
		const email = record.email ?? ''

        if (!username || username.length > 80) {
            return Response.json(
                { success: false, error: 'Invalid username.' },
                { status: 400 }
            )
        }

        const key = 'u_' + Buffer.from(
            username.toLowerCase()
        ).toString('base64url')

        const usernameRef = adminDb.collection('usernames').doc(key)
        const userRef = adminDb.collection('users').doc(auth.uid)
        const outcome = await adminDb.runTransaction(async (transaction) => {
            const existingUsername = await transaction.get(usernameRef)
            const existingUser = await transaction.get(userRef)

            if (
                existingUser.exists &&
                existingUser.data()?.username !== username
            ) {
                return 'immutable'
            }

            if (
                existingUsername.exists &&
                existingUsername.data()?.uid !== auth.uid
            ) {
                return 'taken'
            }

            transaction.set(usernameRef, { uid: auth.uid })
            transaction.set(userRef, { username, email }, { merge: true })

            return 'success'
        })

        if (outcome !== 'success') {
            return Response.json(
                {
                    success: false,
                    error: outcome === 'taken'
                        ? 'Username is already taken.'
                        : 'Username cannot be changed.'
                },
                { status: 409 }
            )
        }

		return Response.json({ success: true, body: { id: auth.uid, username, email, role } }, { status: 200 })
	}
	catch (error) {
        console.error("Account registration failed:", error)
		return Response.json({ success: false, error: (error as Error).message }, { status: 500 })
	}
}
