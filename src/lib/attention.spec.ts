import { describe, expect, it } from 'vitest';
import type { AdminOverview } from './api';
import { findAttention } from './attention';

const good: AdminOverview = {
	backups: [{ id: 'a', name: 'World', state: 'ok', savedAt: null, sizeBytes: null }],
	traffic: { receivedBytes: 10, sentBytes: 5, limitBytes: 100, countedSince: '' },
	updates: { waiting: 2, checkedAt: '', rebootRequired: false, last: null }
};

describe('needs attention', () => {
	it('is empty when all is well or nothing is known', () => {
		expect(findAttention(good)).toEqual([]);
		expect(findAttention({ backups: null, traffic: null, updates: null })).toEqual([]);
	});

	it('mentions a new game version', () => {
		const gameUpdates = [{ id: 'corekeeper', name: 'Core Keeper' }];
		expect(findAttention({ ...good, gameUpdates })).toEqual([
			{ text: 'A new Core Keeper version is out', page: 'game-servers' }
		]);
	});

	it('lists each problem with the page that solves it', () => {
		const items = findAttention({
			backups: [{ id: 'a', name: 'World', state: 'failed', savedAt: null, sizeBytes: null }],
			traffic: { receivedBytes: 80, sentBytes: 5, limitBytes: 100, countedSince: '' },
			updates: {
				waiting: null,
				checkedAt: '',
				rebootRequired: true,
				last: { startedAt: '', finishedAt: '', outcome: 'game-failed' }
			}
		});
		expect(items.map(({ page }) => page)).toEqual([
			'maintenance',
			'maintenance',
			'maintenance',
			'maintenance',
			'monitoring'
		]);
	});
});
