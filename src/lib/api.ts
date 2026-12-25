export interface Session {
	username: string;
	expiresAt: string;
}

export type ServiceState =
	'running' | 'stopped' | 'failed' | 'changing' | 'not-installed' | 'unknown';
/** "not-joinable" means the service is on, but the game did not load. */
export type GameState = ServiceState | 'not-joinable';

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
	state: GameState;
	runningSince: string | null;
	cpuPercent: number | null;
	memoryBytes: number | null;
	players: string[] | null;
	lastSavedAt: string | null;
	lastBackedUpAt: string | null;
}

/** "at" is when it started, or when it is planned to start. */
export interface Maintenance {
	state: 'running' | 'planned';
	at: string;
}

export type GameServers =
	| {
			status: 'available';
			collectedAt: string;
			/** Applies to every game server. */
			maintenance: Maintenance | null;
			servers: GameServer[];
	  }
	| { status: 'unavailable' };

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

export type MaintenanceOutcome = 'done' | 'postponed' | 'backup-failed' | 'game-failed' | 'failed';

export interface Updates {
	/** Null when the VM has not checked recently. */
	waiting: number | null;
	checkedAt: string;
	rebootRequired: boolean;
	last: { startedAt: string; finishedAt: string; outcome: MaintenanceOutcome } | null;
}

/** Null means there is no reading. */
export interface AdminOverview {
	backups: Backup[] | null;
	traffic: Traffic | null;
	updates: Updates | null;
	/** Games with a new version. Missing on an older backend. */
	gameUpdates?: { id: string; name: string }[];
}

export interface ResourceUse {
	id: string;
	name: string;
	cpuPercent: number | null;
	memoryBytes: number;
	cacheBytes: number;
}

/** Null means the value could not be measured. */
export interface GameMemory {
	memoryBytes: number | null;
	cacheBytes: number | null;
	/** Average soon after the last start. */
	startMemoryBytes: number | null;
}

export type OutageTarget = 'vm' | 'backend' | 'website' | 'corekeeper';
export type OutageCause =
	| 'maintenance'
	| 'updates'
	| 'release'
	| 'crash'
	| 'reboot'
	| 'steam'
	| 'closed'
	| 'vm'
	| 'admin'
	| 'restore'
	| 'unknown';

export interface Outage {
	target: OutageTarget;
	startedAt: string;
	/** Null while it is still down. */
	endedAt: string | null;
	cause: OutageCause;
}

export interface OutageHistory {
	recordedSince: string | null;
	outages: Outage[];
}

/** What visitors may see. The other reasons are only in OutageHistory. */
export interface GameOutage {
	startedAt: string;
	/** Null while it is still down. */
	endedAt: string | null;
	planned: boolean;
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

export interface Announcement {
	message: string;
	style: 'info' | 'warning';
	postedAt: string;
	/** Null means it stays until it is removed. */
	expiresAt: string | null;
}

export async function getAnnouncement(): Promise<Announcement | null> {
	const response = await request('/public/announcement', fetch);
	return ((await response.json()) as { announcement: Announcement | null }).announcement;
}

/** Admin only. Replaces the current one. */
export async function postAnnouncement(
	message: string,
	style: Announcement['style'],
	hours: number | null
): Promise<void> {
	await request('/admin/announcement', fetch, {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ message, style, hours })
	});
}

/** Admin only. */
export async function removeAnnouncement(): Promise<void> {
	await request('/admin/announcement', fetch, { method: 'DELETE' });
}

/** The past 30 days, newest first. */
export async function getGameOutages(id: string): Promise<{ outages: GameOutage[] }> {
	const response = await request(`/public/games/${encodeURIComponent(id)}/outages`, fetch);
	return (await response.json()) as { outages: GameOutage[] };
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

/** Admin only. Null while there are no readings. */
export async function getResources(): Promise<ResourceUse[] | null> {
	const response = await request('/admin/resources', fetch);
	return ((await response.json()) as { services: ResourceUse[] | null }).services;
}

export interface Database {
	/** Null while there are no readings. */
	service: Service | null;
	backup: Backup | null;
	details: {
		version: string;
		startedAt: string;
		sizeBytes: number;
		connections: { used: number; limit: number };
		tables: { name: string; rows: number; sizeBytes: number }[];
	};
}

/** Admin only. */
export async function getDatabase(): Promise<Database> {
	const response = await request('/admin/database', fetch);
	return (await response.json()) as Database;
}

export interface Container {
	name: string;
	image: string;
	state: ServiceState;
	runningSince: string | null;
	stoppedAt: string | null;
	restarts: number;
	builtAt: string | null;
	cpuPercent: number | null;
	memoryBytes: number | null;
}

export interface Docker {
	/** Null while there are no readings. */
	service: Service | null;
	/** Null before the VM shares them. */
	details: { version: string; checkedAt: string; containers: Container[] } | null;
}

/** Admin only. */
export async function getDocker(): Promise<Docker> {
	const response = await request('/admin/docker', fetch);
	return (await response.json()) as Docker;
}

/** Admin only. */
export async function getOutages(): Promise<OutageHistory> {
	const response = await request('/admin/outages', fetch);
	return (await response.json()) as OutageHistory;
}

/** Admin only. */
export async function getGameMemory(id: string): Promise<GameMemory> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/memory`, fetch);
	return (await response.json()) as GameMemory;
}

export type GameAction = 'start' | 'stop' | 'restart';
export type ControlAction = GameAction | 'reboot' | 'restore' | 'update';
export type ActionOutcome =
	| 'done'
	| 'backup-failed'
	| 'busy'
	| 'failed'
	| 'invalid'
	| 'undone'
	| 'download-failed'
	| 'up-to-date'
	| 'unknown';

export interface WorldBackup {
	id: string;
	savedAt: string;
	sizeBytes: number;
}

/** Admin only. The past 7 days, newest first. Null while the VM sends no readings. */
export async function getWorldBackups(id: string): Promise<{ backups: WorldBackup[] | null }> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/backups`, fetch);
	return (await response.json()) as { backups: WorldBackup[] | null };
}

export interface GameVersion {
	installedAt: string | null;
	releasedAt: string | null;
	checkedAt: string;
	/** Null when Steam was not checked recently. */
	updateAvailable: boolean | null;
}

/** Admin only. Null before the VM asks Steam. */
export async function getGameVersion(id: string): Promise<GameVersion | null> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/version`, fetch);
	return ((await response.json()) as { version: GameVersion | null }).version;
}

/** Admin only. Answers at once; the update goes on in the background. */
export async function updateGame(id: string, confirm: string): Promise<ControlStatus> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/update`, fetch, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ confirm })
	});
	return (await response.json()) as ControlStatus;
}

/** Admin only. Answers at once; the restore goes on in the background. */
export async function restoreWorld(
	id: string,
	backupId: string,
	confirm: string
): Promise<ControlStatus> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/restore`, fetch, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ backupId, confirm })
	});
	return (await response.json()) as ControlStatus;
}

export interface ControlStatus {
	/** False on a development backend, which never controls the real game. */
	enabled: boolean;
	running: { action: ControlAction; startedAt: string } | null;
	last: { action: ControlAction; outcome: ActionOutcome; finishedAt: string } | null;
}

/** Admin only. */
export async function getControlStatus(id: string): Promise<ControlStatus> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/control`, fetch);
	return (await response.json()) as ControlStatus;
}

/** Needed to start a game while others are on. They are stopped first. */
export interface Replace {
	games: string[];
	confirm: string;
}

/** Admin only. Answers at once; the action goes on in the background. */
export async function startGameAction(
	id: string,
	action: GameAction,
	replace?: Replace
): Promise<ControlStatus> {
	const response = await request(`/admin/games/${encodeURIComponent(id)}/actions`, fetch, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ action, replace })
	});
	return (await response.json()) as ControlStatus;
}

/** Admin only. */
export async function getVmControlStatus(): Promise<ControlStatus> {
	const response = await request('/admin/vm/control', fetch);
	return (await response.json()) as ControlStatus;
}

/** Admin only. Answers at once; the backup and reboot go on in the background. */
export async function rebootVm(): Promise<ControlStatus> {
	const response = await request('/admin/vm/reboot', fetch, { method: 'POST' });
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
