import { describe, expect, it } from 'vitest';
import { nextSorting, sortServices, type Sorting } from './sort';

const service = (name: string, memoryBytes: number, cpuPercent: number | null) => ({
	id: name,
	name,
	memoryBytes,
	cacheBytes: 0,
	cpuPercent
});
const services = [
	service('Docker', 60, null),
	service('nginx', 5, 2),
	service('Core Keeper', 900, 1)
];
const names = (sorting: Sorting, search?: string) =>
	sortServices(services, sorting, search).map(({ name }) => name);

describe('service sorting', () => {
	it('sorts either way, with unknown values last', () => {
		expect(names({ key: 'memoryBytes', descending: true })).toEqual([
			'Core Keeper',
			'Docker',
			'nginx'
		]);
		expect(names({ key: 'cpuPercent', descending: true })).toEqual([
			'nginx',
			'Core Keeper',
			'Docker'
		]);
		expect(names({ key: 'cpuPercent', descending: false })).toEqual([
			'Core Keeper',
			'nginx',
			'Docker'
		]);
		expect(names({ key: 'name', descending: false })).toEqual(['Core Keeper', 'Docker', 'nginx']);
	});

	it('searches names without minding capitals', () => {
		expect(names({ key: 'name', descending: false }, ' KEEP ')).toEqual(['Core Keeper']);
	});

	it('turns around when the same column is chosen again', () => {
		const first = nextSorting({ key: 'memoryBytes', descending: true }, 'name');
		expect(first).toEqual({ key: 'name', descending: false });
		expect(nextSorting(first, 'name').descending).toBe(true);
	});
});
