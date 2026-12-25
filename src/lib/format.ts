const units = ['B', 'KB', 'MB', 'GB', 'TB'];

export function formatBytes(bytes: number): string {
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit++;
	}
	return `${value.toFixed(unit === 0 || value >= 100 ? 0 : 1)} ${units[unit]}`;
}

/** Hosting plans count 1 GB as 1,000,000,000 bytes. */
export function formatPlanGigabytes(bytes: number): string {
	const gigabytes = bytes / 1e9;
	return `${gigabytes.toLocaleString('en-GB', { maximumFractionDigits: gigabytes < 100 ? 1 : 0 })} GB`;
}

export function formatDuration(seconds: number): string {
	const minutes = Math.floor(seconds / 60);
	const hours = Math.floor(minutes / 60);
	const days = Math.floor(hours / 24);
	if (days > 0) return `${days}d ${hours % 24}h`;
	if (hours > 0) return `${hours}h ${minutes % 60}m`;
	return `${minutes}m`;
}

/** Like formatDuration, but exact below an hour. */
export function formatShortDuration(seconds: number): string {
	const whole = Math.max(0, Math.round(seconds));
	if (whole < 60) return `${whole}s`;
	if (whole < 3600)
		return whole % 60 ? `${Math.floor(whole / 60)}m ${whole % 60}s` : `${whole / 60}m`;
	return formatDuration(whole);
}

/** Written like 6:05pm. The device's language must not change that. */
const twelveHours = { hour: 'numeric', minute: '2-digit', hourCycle: 'h12' } as const;
const joinPeriod = (text: string) =>
	text.replace(/\s[ap]\.?m\.?$/i, (end) => end.replace(/[\s.]/g, '').toLowerCase());

const malaysiaTime = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Asia/Kuala_Lumpur',
	day: 'numeric',
	month: 'short',
	...twelveHours,
	second: '2-digit'
});

const malaysiaClock = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Asia/Kuala_Lumpur',
	...twelveHours
});

const malaysiaDay = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Asia/Kuala_Lumpur',
	day: 'numeric',
	month: 'short'
});

export function formatTime(time: string | number): string {
	return joinPeriod(malaysiaTime.format(new Date(time)));
}

export function formatClock(time: number): string {
	return joinPeriod(malaysiaClock.format(time));
}

export function formatDay(time: number): string {
	return malaysiaDay.format(time);
}

export function formatPercent(value: number): string {
	return `${value.toFixed(value > 0 && value < 10 ? 1 : 0)}%`;
}

export function orNoReading(value: number | null, format: (value: number) => string): string {
	return value === null ? 'No reading' : format(value);
}

export function playersOnline(players: string[] | null): string {
	if (!players) return 'Player count unavailable';
	if (players.length === 0) return 'Nobody online';
	return `${players.length} ${players.length === 1 ? 'player' : 'players'} online`;
}
