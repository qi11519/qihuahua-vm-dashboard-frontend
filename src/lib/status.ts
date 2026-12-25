import type { GameServer, GameServers, GameState, Service } from './api.ts';

export interface Status {
	level: 'good' | 'busy' | 'down' | 'unknown';
	text: string;
}

function list(names: string[]): string {
	if (names.length < 2) return names.join('');
	return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

const offStates: GameState[] = ['stopped', 'failed', 'not-installed'];

/** Only one should be on at a time. An unknown state counts as on, to be careful. */
export function gamesOn(servers: GameServer[]): GameServer[] {
	return servers.filter(({ state }) => !offStates.includes(state));
}

/** One line for everyone: is it all up? Says "unknown" rather than guessing. */
export function describeStatus(services: Service[], games: GameServers): Status {
	const servers = games.status === 'available' ? games.servers : [];
	const inMaintenance = games.status === 'available' && games.maintenance?.state === 'running';
	const named = (items: { name: string; state: GameState }[], states: GameState[]) =>
		items.filter(({ state }) => states.includes(state)).map(({ name }) => name);

	// Services can restart during maintenance too, so it explains everything that is down.
	if (inMaintenance) {
		return { level: 'busy', text: 'Maintenance: game servers are paused and will be back soon' };
	}
	const all = [...servers, ...services];
	// Games take turns, so one that is switched off is not a problem.
	const down = [
		...named(servers, ['failed', 'not-installed']),
		...named(services, ['stopped', 'failed', 'not-installed'])
	];
	if (down.length > 0) {
		return { level: 'down', text: `${list(down)} ${down.length === 1 ? 'is' : 'are'} down` };
	}
	const notJoinable = named(all, ['not-joinable']);
	if (notJoinable.length > 0) {
		return { level: 'down', text: `Nobody can join ${list(notJoinable)} right now` };
	}
	const changing = named(all, ['changing']);
	if (changing.length > 0) {
		return {
			level: 'busy',
			text: `${list(changing)} ${changing.length === 1 ? 'is' : 'are'} starting or stopping`
		};
	}
	if (games.status === 'unavailable' || all.some(({ state }) => state === 'unknown')) {
		return { level: 'unknown', text: 'Some statuses are unknown right now' };
	}
	const text = gamesOn(servers).length > 0 ? 'Everything is running' : 'All services are running';
	return { level: 'good', text };
}
