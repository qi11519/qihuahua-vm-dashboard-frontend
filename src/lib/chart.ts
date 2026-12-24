import type { History } from './api.ts';

export interface ChartPoint {
	time: number;
	value: number | null;
}

/** Splits a line where readings are missing, so gaps stay visible. */
export function splitAtGaps(points: ChartPoint[], bucketMs: number) {
	const parts: { time: number; value: number }[][] = [];
	let lastTime = -Infinity;
	for (const { time, value } of points) {
		if (value === null) continue;
		if (time - lastTime > bucketMs * 1.5) parts.push([]);
		parts.at(-1)?.push({ time, value });
		lastTime = time;
	}
	return parts;
}

/** Rounds up to 1, 2 or 5 times a power of ten, in the unit it will be shown in. */
export function niceMaxBytes(highest: number): number {
	let unit = 1024;
	while (highest > unit * 1000) unit *= 1024;
	const inUnit = Math.max(highest / unit, 1);
	const power = 10 ** Math.floor(Math.log10(inUnit));
	const step = [1, 2, 5, 10].find((size) => size * power >= inUnit) ?? 10;
	return step * power * unit;
}

export function nearestIndex(times: number[], target: number): number {
	let best = -1;
	let distance = Infinity;
	times.forEach((time, index) => {
		if (Math.abs(time - target) < distance) {
			best = index;
			distance = Math.abs(time - target);
		}
	});
	return best;
}

/** Rounds up to an even whole number, so the middle of the scale is whole too. */
export function niceMaxCount(highest: number): number {
	return Math.max(2, Math.ceil(highest / 2) * 2);
}

/** The time settings shared by every chart of one history. */
export function chartPeriod({ from, to, bucketSeconds, points }: History<{ at: string }>) {
	return {
		times: points.map(({ at }) => Date.parse(at)),
		from: Date.parse(from),
		to: Date.parse(to),
		bucketMs: bucketSeconds * 1000
	};
}
