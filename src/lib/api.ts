export interface Session {
	username: string;
	expiresAt: string;
}

export type ServiceState =
	'running' | 'stopped' | 'failed' | 'changing' | 'not-installed' | 'unknown';

export interface Service {
	id: string;
	name: string;
	state: ServiceState;
	runningSince: string | null;
}

/** Null means the value could not be measured. */
export interface AvailableOverview {
	status: 'available';
	collectedAt: string;
	uptimeSeconds: number | null;
	load: [number, number, number] | null;
	cpu: { usagePercent: number | null; cores: number | null };
	memory: { totalBytes: number; availableBytes: number; cacheBytes: number } | null;
	disk: { totalBytes: number; usedBytes: number; availableBytes: number } | null;
	network: { receivedBytesPerSecond: number; sentBytesPerSecond: number } | null;
	services: Service[];
}

export type Overview = AvailableOverview | { status: 'unavailable' };

export type HistoryRange = '1h' | '24h' | '7d';

export interface HistoryPoint {
	at: string;
	cpuPercent: number | null;
	memoryPercent: number | null;
	diskPercent: number | null;
	receivedBytesPerSecond: number | null;
	sentBytesPerSecond: number | null;
}

export interface History {
	from: string;
	to: string;
	bucketSeconds: number;
	points: HistoryPoint[];
}

export class ApiError extends Error {
	constructor(readonly status: number) {
		super(`Request failed (${status})`);
	}
}

async function request(path: string, fetcher: typeof fetch, init?: RequestInit): Promise<Response> {
	const response = await fetcher(`/api/admin${path}`, {
		...init,
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok) throw new ApiError(response.status);
	return response;
}

/** Returns undefined when nobody is logged in. */
export async function getSession(fetcher: typeof fetch = fetch): Promise<Session | undefined> {
	try {
		const response = await request('/auth/session', fetcher);
		return (await response.json()) as Session;
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) return undefined;
		throw error;
	}
}

export async function login(username: string, password: string): Promise<void> {
	await request('/auth/login', fetch, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ username, password })
	});
}

export async function logout(): Promise<void> {
	await request('/auth/logout', fetch, { method: 'POST' });
}

export async function getOverview(): Promise<Overview> {
	const response = await request('/monitoring/overview', fetch);
	return (await response.json()) as Overview;
}

export async function getHistory(range: HistoryRange): Promise<History> {
	const response = await request(`/monitoring/history?range=${range}`, fetch);
	return (await response.json()) as History;
}
