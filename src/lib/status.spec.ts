import { describe, expect, it } from 'vitest';
import type { GameServers, GameState, Maintenance, ServiceState } from './api';
import { describeStatus } from './status';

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
			lastSavedAt: null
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
		expect(describeStatus(up, games('stopped')).text).toBe('Core Keeper is down');
		expect(describeStatus([service('Docker', 'failed')], games('failed'))).toEqual({
			level: 'down',
			text: 'Core Keeper and Docker are down'
		});
		expect(describeStatus(up, games('changing')).level).toBe('busy');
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
		expect(describeStatus(up, games('stopped', { state: 'planned', at: '' })).level).toBe('down');
	});
});
