import { describe, expect, it } from 'vitest';
import { nearestIndex, niceMaxBytes, niceMaxCount, splitAtGaps } from './chart';

describe('chart', () => {
	it('breaks the line where readings are missing or unknown', () => {
		const point = (time: number, value: number | null = 1) => ({ time, value });
		const parts = splitAtGaps(
			[point(0), point(10), point(50), point(60, null), point(70), point(80)],
			10
		);
		expect(parts.map((part) => part.map(({ time }) => time))).toEqual([[0, 10], [50], [70, 80]]);
	});

	it('picks a round top value', () => {
		expect(niceMaxBytes(0)).toBe(1024);
		expect(niceMaxBytes(130 * 1024)).toBe(200 * 1024);
		expect(niceMaxBytes(3 * 1024 ** 2)).toBe(5 * 1024 ** 2);
		expect([0, 2, 3].map(niceMaxCount)).toEqual([2, 2, 4]);
	});

	it('finds the closest reading', () => {
		expect(nearestIndex([0, 10, 20], 14)).toBe(1);
		expect(nearestIndex([], 14)).toBe(-1);
	});
});
