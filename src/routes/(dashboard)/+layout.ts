import { resolve } from '$app/paths';
import { error, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/api.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ fetch }) => {
	const session = await getSession(fetch).catch(() =>
		error(503, 'The backend is not responding. Check that it is running, then try again.')
	);
	if (!session) redirect(307, resolve('/login'));
	return { session };
};
