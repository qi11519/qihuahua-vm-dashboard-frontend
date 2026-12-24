import { describe, expect, it } from 'vitest';
import { formatBytes, formatDuration, formatTime } from './format';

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
		expect(formatTime('2026-12-24T16:30:05.000Z')).toBe('25 Dec, 00:30:05');
	});
});
