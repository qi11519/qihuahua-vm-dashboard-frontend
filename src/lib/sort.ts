import type { ResourceUse } from './api.ts';

export type SortKey = 'name' | 'memoryBytes' | 'cacheBytes' | 'cpuPercent';

export interface Sorting {
	key: SortKey;
	descending: boolean;
}

/** Numbers start with the largest, names with A. The same column again turns it around. */
export function nextSorting(current: Sorting, key: SortKey): Sorting {
	if (current.key === key) return { key, descending: !current.descending };
	return { key, descending: key !== 'name' };
}

/** Unknown values always come last. */
export function sortServices(
	services: ResourceUse[],
	{ key, descending }: Sorting,
	search = ''
): ResourceUse[] {
	const wanted = search.trim().toLowerCase();
	return services
		.filter(({ name }) => name.toLowerCase().includes(wanted))
		.sort((a, b) => {
			const [x, y] = [a[key], b[key]];
			const byName = a.name.localeCompare(b.name);
			if (x === y) return byName;
			if (x === null) return 1;
			if (y === null) return -1;
			const order = typeof x === 'number' && typeof y === 'number' ? x - y : byName;
			return descending ? -order : order;
		});
}
