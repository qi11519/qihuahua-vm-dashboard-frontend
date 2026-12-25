import { getAnnouncement, type Announcement } from './api.ts';

let current = $state.raw<Announcement | null>(null);

/** Shared, so a change on the Maintenance page shows in the box at once. */
export const announcement = {
	get current() {
		return current;
	},
	set current(next: Announcement | null) {
		current = next;
	},
	async refresh() {
		current = await getAnnouncement();
	}
};
