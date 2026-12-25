import { describe, expect, it } from 'vitest';
import type { GameServers, GameState, Maintenance, ServiceState } from './api';
import { describeStatus, gamesOn } from './status';

const service = (name: string, state: ServiceState) => ({
	id: name,
	name,
	state,
	runningSince: null
});
const games = (state: GameState, maintenance: Maintenance | null = null): GameServers => ({
	status: 'available',
	collectedAt: '',
	maintenance,
	servers: [
		{
			...service('Core Keeper', 'running'),
			state,
			cpuPercent: null,
			memoryBytes: null,
			players: null,
			lastSavedAt: null,
			lastBackedUpAt: null
		}
	]
});
const up = [service('Docker', 'running')];

describe('status banner', () => {
	it('is good only when everything is known to run', () => {
		expect(describeStatus(up, games('running'))).toEqual({
			level: 'good',
			text: 'Everything is running'
		});
		expect(describeStatus(up, { status: 'unavailable' }).level).toBe('unknown');
		expect(describeStatus([service('Docker', 'unknown')], games('running')).level).toBe('unknown');
	});

	it('names what is down', () => {
		expect(describeStatus(up, games('failed')).text).toBe('Core Keeper is down');
		expect(describeStatus([service('Docker', 'stopped')], games('running')).text).toBe(
			'Docker is down'
		);
		expect(describeStatus([service('Docker', 'failed')], games('failed'))).toEqual({
			level: 'down',
			text: 'Core Keeper and Docker are down'
		});
		expect(describeStatus(up, games('changing')).level).toBe('busy');
	});

	it('does not call a game that is switched off down', () => {
		expect(describeStatus(up, games('stopped'))).toEqual({
			level: 'good',
			text: 'All services are running'
		});
	});

	it('counts a game as on unless it is known to be off', () => {
		const isOn = (state: GameState) => {
			const result = games(state);
			return result.status === 'available' && gamesOn(result.servers).length === 1;
		};
		for (const state of ['running', 'not-joinable', 'changing', 'unknown'] as const) {
			expect(isOn(state)).toBe(true);
		}
		for (const state of ['stopped', 'failed', 'not-installed'] as const) {
			expect(isOn(state)).toBe(false);
		}
	});

	it('never calls a game that nobody can join good', () => {
		expect(describeStatus(up, games('not-joinable'))).toEqual({
			level: 'down',
			text: 'Nobody can join Core Keeper right now'
		});
	});

	it('explains maintenance instead of calling it down', () => {
		expect(describeStatus(up, games('stopped', { state: 'running', at: '' })).level).toBe('busy');
		// Planned maintenance does not hide a server that is down now.
		expect(describeStatus(up, games('failed', { state: 'planned', at: '' })).level).toBe('down');
	});
});
