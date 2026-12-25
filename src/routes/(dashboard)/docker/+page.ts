import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Only decides what to show. The backend itself refuses visitors.
export const load: PageLoad = async ({ parent }) => {
	const { session } = await parent();
	if (!session) redirect(307, resolve('/login'));
};
