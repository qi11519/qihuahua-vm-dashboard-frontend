import { error } from '@sveltejs/kit';
import { getSession } from '#lib/api.ts';
import type { LayoutLoad } from './$types';

/** Visitors have no session. They see the public pages only. */
export const load: LayoutLoad = async ({ fetch }) => {
	const session = await getSession(fetch).catch(() =>
		error(503, 'The backend is not responding. Check that it is running, then try again.')
	);
	return { session };
};
