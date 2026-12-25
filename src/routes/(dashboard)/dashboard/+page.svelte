<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Clock from '@lucide/svelte/icons/clock';
	import Cpu from '@lucide/svelte/icons/cpu';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import MemoryStick from '@lucide/svelte/icons/memory-stick';
	import Network from '@lucide/svelte/icons/network';
	import {
		getGameServers,
		getHistory,
		getOverview,
		type AvailableOverview,
		type GameServers,
		type History,
		type HistoryPoint
	} from '#lib/api.ts';
	import AttentionBox from '#lib/components/AttentionBox.svelte';
	import GamePanel from '#lib/components/GamePanel.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import StatusBanner from '#lib/components/StatusBanner.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes, formatDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import { gamesOn } from '#lib/status.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let overview = $state<AvailableOverview>();
	let problem = $state<string>();

	$effect(() =>
		startPolling({
			load: getOverview,
			everyMs: 5_000,
			onResult: (result) => {
				if (result.status === 'available') {
					overview = result;
					problem = undefined;
				} else {
					problem = 'The server is not sending readings right now.';
				}
			},
			onProblem: () => (problem = 'The backend is not responding.')
		})
	);

	let games = $state.raw<GameServers>();
	$effect(() =>
		startPolling({
			load: getGameServers,
			everyMs: 5_000,
			onResult: (result) => (games = result),
			onProblem: () => (games = { status: 'unavailable' })
		})
	);

	let history = $state.raw<History>();
	$effect(() =>
		startPolling({
			load: () => getHistory('1h'),
			everyMs: 60_000,
			onResult: (result) => (history = result),
			// The small lines are an extra, so they just disappear.
			onProblem: () => (history = undefined)
		})
	);

	function trend(value: (point: HistoryPoint) => number | null, minMax: number) {
		return (
			history && {
				points: history.points.map((point) => ({
					time: Date.parse(point.at),
					value: value(point)
				})),
				bucketMs: history.bucketSeconds * 1000,
				minMax
			}
		);
	}
	const total = ({ receivedBytesPerSecond, sentBytesPerSecond }: HistoryPoint) =>
		receivedBytesPerSecond === null || sentBytesPerSecond === null
			? null
			: receivedBytesPerSecond + sentBytesPerSecond;

	const memoryUsed = $derived(
		overview?.memory ? overview.memory.totalBytes - overview.memory.availableBytes : null
	);
</script>

<svelte:head><title>Overview · Qihuahua VM</title></svelte:head>

<header class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
	<h1 class="text-2xl font-semibold">Overview</h1>
	{#if overview}
		<p class="text-sm text-muted">Updated {formatTime(overview.collectedAt)}</p>
	{/if}
</header>

{#if overview && games && !problem}
	<StatusBanner services={overview.services} {games} />
{/if}
{#if data.session}
	<AttentionBox />
{/if}

{#if problem}
	<ProblemNotice text={overview ? `${problem} Showing the last known values.` : problem} />
{/if}

{#if overview}
	<div class={['grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5', problem && 'opacity-60']}>
		<StatCard
			label="CPU"
			icon={Cpu}
			value={overview.cpu.usagePercent === null ? null : `${overview.cpu.usagePercent.toFixed(0)}%`}
			percent={overview.cpu.usagePercent}
			trend={trend((point) => point.cpuPercent, 25)}
			detail={[
				overview.cpu.cores && `${overview.cpu.cores} cores`,
				overview.load && `load ${overview.load[0].toFixed(2)}`
			]
				.filter(Boolean)
				.join(' · ')}
		/>
		<StatCard
			label="Memory"
			icon={MemoryStick}
			value={memoryUsed === null ? null : formatBytes(memoryUsed)}
			percent={overview.memory && memoryUsed !== null
				? (memoryUsed / overview.memory.totalBytes) * 100
				: null}
			trend={trend((point) => point.memoryPercent, 50)}
			detail={overview.memory &&
				`of ${formatBytes(overview.memory.totalBytes)} · ${formatBytes(overview.memory.cacheBytes)} file cache`}
		/>
		<StatCard
			label="Disk"
			icon={HardDrive}
			value={overview.disk && formatBytes(overview.disk.usedBytes)}
			percent={overview.disk && (overview.disk.usedBytes / overview.disk.totalBytes) * 100}
			detail={overview.disk &&
				`of ${formatBytes(overview.disk.totalBytes)} · ${formatBytes(overview.disk.availableBytes)} free`}
		/>
		<StatCard
			label="Network"
			icon={Network}
			value={overview.network && `${formatBytes(overview.network.receivedBytesPerSecond)}/s in`}
			trend={trend(total, 100 * 1024)}
			detail={overview.network && `${formatBytes(overview.network.sentBytesPerSecond)}/s out`}
		/>
		<StatCard
			label="Uptime"
			icon={Clock}
			value={overview.uptimeSeconds === null ? null : formatDuration(overview.uptimeSeconds)}
			detail="since the server last started"
		/>
	</div>

	{#if games?.status === 'available'}
		<div class={[problem && 'opacity-60']}>
			{#each gamesOn(games.servers) as server (server.id)}
				<GamePanel {server} now={Date.parse(games.collectedAt)} />
			{:else}
				<a
					href={resolve('/(dashboard)/game-servers')}
					class="mt-3 flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-muted hover:bg-line"
				>
					No game server is running. See all game servers
					<ChevronRight size={16} />
				</a>
			{/each}
		</div>
	{/if}
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
