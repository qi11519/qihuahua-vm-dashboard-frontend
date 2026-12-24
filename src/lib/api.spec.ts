import { describe, expect, it } from 'vitest';
import { getSession } from './api';

const answer = (status: number, body: unknown) => () =>
	Promise.resolve(Response.json(body, { status }));

describe('getSession', () => {
	it('returns the session when logged in', async () => {
		const session = { username: 'owner', expiresAt: '2026-12-24T00:00:00.000Z' };
		expect(await getSession(answer(200, session))).toEqual(session);
	});

	it('returns undefined when not logged in', async () => {
		expect(await getSession(answer(401, { error: 'Login required' }))).toBeUndefined();
	});

	it('does not treat a broken backend as logged out', async () => {
		await expect(getSession(answer(500, {}))).rejects.toThrow('500');
	});
});
