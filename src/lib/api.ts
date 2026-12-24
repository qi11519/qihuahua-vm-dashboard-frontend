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

export interface GameHistoryPoint {
	at: string;
	cpuPercent: number | null;
	memoryBytes: number | null;
	playerCount: number | null;
}

export interface History<Point = HistoryPoint> {
	from: string;
	to: string;
	bucketSeconds: number;
	points: Point[];
}

/** Null means the value could not be measured. */
export interface GameServer {
	id: string;
	name: string;
	state: ServiceState;
	runningSince: string | null;
	cpuPercent: number | null;
	memoryBytes: number | null;
	players: string[] | null;
	lastSavedAt: string | null;
}

export type GameServers =
	{ status: 'available'; collectedAt: string; servers: GameServer[] } | { status: 'unavailable' };

export type BackupState = 'ok' | 'late' | 'failed' | 'none' | 'unknown';

export interface Backup {
	id: string;
	name: string;
	state: BackupState;
	savedAt: string | null;
	sizeBytes: number | null;
}

export interface Traffic {
	receivedBytes: number;
	sentBytes: number;
	limitBytes: number;
	countedSince: string;
}

/** Null means there is no reading. */
export interface AdminOverview {
	backups: Backup[] | null;
	traffic: Traffic | null;
}

export interface LogEntry {
	id: number;
	at: string;
	level: 'info' | 'warning' | 'error';
	text: string;
}

export interface LogPage {
	/** Changes when the backend restarts. */
	instance: string;
	entries: LogEntry[];
}

export class ApiError extends Error {
	constructor(readonly status: number) {
		super(`Request failed (${status})`);
	}
}

async function request(path: string, fetcher: typeof fetch, init?: RequestInit): Promise<Response> {
	const response = await fetcher(`/api${path}`, {
		...init,
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok) throw new ApiError(response.status);
	return response;
}

/** Returns undefined when nobody is logged in. */
export async function getSession(fetcher: typeof fetch = fetch): Promise<Session | undefined> {
	try {
		const response = await request('/admin/auth/session', fetcher);
		return (await response.json()) as Session;
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) return undefined;
		throw error;
	}
}

export async function login(username: string, password: string): Promise<void> {
	await request('/admin/auth/login', fetch, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ username, password })
	});
}

export async function logout(): Promise<void> {
	await request('/admin/auth/logout', fetch, { method: 'POST' });
}

export async function getOverview(): Promise<Overview> {
	const response = await request('/public/overview', fetch);
	return (await response.json()) as Overview;
}

export async function getHistory(range: HistoryRange): Promise<History> {
	const response = await request(`/public/history?range=${range}`, fetch);
	return (await response.json()) as History;
}

export async function getGameServers(): Promise<GameServers> {
	const response = await request('/public/games', fetch);
	return (await response.json()) as GameServers;
}

export async function getGameHistory(
	id: string,
	range: HistoryRange
): Promise<History<GameHistoryPoint>> {
	const path = `/public/games/${encodeURIComponent(id)}/history?range=${range}`;
	const response = await request(path, fetch);
	return (await response.json()) as History<GameHistoryPoint>;
}

/** Admin only. */
export async function getAdminOverview(): Promise<AdminOverview> {
	const response = await request('/admin/overview', fetch);
	return (await response.json()) as AdminOverview;
}

export type StepState = 'pending' | 'running' | 'waiting' | 'done' | 'failed' | 'skipped';
export type ReleaseState = 'running' | 'waiting' | 'live' | 'failed' | 'cancelled';

export interface Release {
	id: number;
	title: string;
	commit: string;
	state: ReleaseState;
	startedAt: string;
	finishedAt: string | null;
	url: string;
}

export interface Project {
	id: string;
	name: string;
	/** Newest first. Null means GitHub could not be read. */
	releases: Release[] | null;
	steps: { name: string; state: StepState }[];
}

export interface Deployments {
	checkedAt: string | null;
	stale: boolean;
	projects: Project[];
}

/** Admin only. */
export async function getDeployments(fresh = false): Promise<Deployments> {
	const response = await request(`/admin/deployments${fresh ? '?fresh=1' : ''}`, fetch, undefined);
	return (await response.json()) as Deployments;
}

export type GameAction = 'start' | 'stop' | 'restart';
export type ActionOutcome = 'done' | 'backup-failed' | 'busy' | 'failed' | 'unknown';

export interface ControlStatus {
	/** False on a development backend, which never controls the real game. */
	enabled: boolean;
	running: { action: GameAction; startedAt: string } | null;
	last: { action: GameAction; outcome: ActionOutcome; finishedAt: string } | null;
}

/** Admin only. */
export async function getControlStatus(id: string): Promise<ControlStatus> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/control`, fetch);
	return (await response.json()) as ControlStatus;
}

/** Admin only. Answers at once; the action goes on in the background. */
export async function startGameAction(id: string, action: GameAction): Promise<ControlStatus> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/actions`, fetch, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ action })
	});
	return (await response.json()) as ControlStatus;
}

/** Admin only. Null if the game has none. */
export async function getGameId(id: string): Promise<string | null> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/game-id`, fetch);
	return ((await response.json()) as { gameId: string | null }).gameId;
}

async function readLogs(
	path: string,
	instance: string | undefined,
	afterId: number
): Promise<LogPage> {
	const query = new URLSearchParams({ after: String(afterId) });
	if (instance) query.set('instance', instance);
	const response = await request(`${path}?${query}`, fetch);
	return (await response.json()) as LogPage;
}

/** Admin only. */
export function getLogs(instance: string | undefined, afterId: number): Promise<LogPage> {
	return readLogs('/admin/logs', instance, afterId);
}

/** Admin only. */
export function getGameLogs(
	id: string,
	instance: string | undefined,
	afterId: number
): Promise<LogPage> {
	return readLogs(`/admin/games/${encodeURIComponent(id)}/logs`, instance, afterId);
}
