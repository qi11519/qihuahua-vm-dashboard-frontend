import { describe, expect, it } from 'vitest';
import {
	formatPlanGigabytes,
	formatBytes,
	formatClock,
	formatDuration,
	formatTime,
	orNoReading,
	playersOnline
} from './format';

describe('format', () => {
	it('shows sizes in readable units', () => {
		expect(formatBytes(0)).toBe('0 B');
		expect(formatBytes(1536)).toBe('1.5 KB');
		expect(formatBytes(7894 * 1024 ** 2)).toBe('7.7 GB');
		expect(formatBytes(500 * 1024 ** 2)).toBe('500 MB');
	});

	it('shows durations with the two largest units', () => {
		expect(formatDuration(59)).toBe('0m');
		expect(formatDuration(3_720)).toBe('1h 2m');
		expect(formatDuration(165_600)).toBe('1d 22h');
	});

	it('shows Malaysia time whatever the device timezone is', () => {
		expect(formatTime('2026-12-24T16:30:05.000Z')).toBe('25 Dec, 12:30:05am');
		expect(formatTime('2026-12-24T04:05:09.000Z')).toBe('24 Dec, 12:05:09pm');
		expect(formatClock(Date.parse('2026-12-24T22:00:00.000Z'))).toBe('6:00am');
	});

	it('never shows unknown values as zero', () => {
		expect(orNoReading(null, String)).toBe('No reading');
		expect(orNoReading(0, String)).toBe('0');
		expect(playersOnline(null)).toBe('Player count unavailable');
		expect(playersOnline([])).toBe('Nobody online');
		expect(playersOnline(['One'])).toBe('1 player online');
	});
});

describe('formatPlanGigabytes', () => {
	it('counts like hosting plans do', () => {
		expect(formatPlanGigabytes(2_000e9)).toBe('2,000 GB');
		expect(formatPlanGigabytes(12.34e9)).toBe('12.3 GB');
	});
});
