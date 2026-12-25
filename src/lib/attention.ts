import type { AdminOverview } from './api.ts';

export interface AttentionItem {
	text: string;
	page: 'maintenance' | 'monitoring' | 'game-servers';
}

const TRAFFIC_WARN_PERCENT = 80;

/** Only things the owner should act on. Empty when all is well. */
export function findAttention({
	backups,
	traffic,
	updates,
	gameUpdates = []
}: AdminOverview): AttentionItem[] {
	const items: AttentionItem[] = [];
	const maintenance = (text: string) => items.push({ text, page: 'maintenance' });

	for (const { name, state } of backups ?? []) {
		if (state === 'failed') maintenance(`Backup failed: ${name}`);
		else if (state === 'late') maintenance(`Backup is late: ${name}`);
		else if (state === 'none') maintenance(`No backup yet: ${name}`);
	}
	for (const { name } of gameUpdates) {
		items.push({ text: `A new ${name} version is out`, page: 'game-servers' });
	}
	if (updates) {
		const outcome = updates.last?.outcome;
		if (outcome === 'game-failed') maintenance('Core Keeper did not start after maintenance');
		else if (outcome === 'failed') maintenance('The last Ubuntu update failed');
		else if (outcome === 'backup-failed') {
			maintenance('Updates were not installed, because the world backup failed');
		}
		if (updates.waiting === null) maintenance('Ubuntu updates were not checked recently');
		if (updates.rebootRequired) maintenance('The VM needs a reboot to finish an update');
	}
	if (traffic) {
		const percent = ((traffic.receivedBytes + traffic.sentBytes) / traffic.limitBytes) * 100;
		if (percent >= TRAFFIC_WARN_PERCENT) {
			items.push({
				text: `${percent.toFixed(0)}% of this month's traffic is used`,
				page: 'monitoring'
			});
		}
	}
	return items;
}
