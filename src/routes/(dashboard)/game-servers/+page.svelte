<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { getGameServers, type GameServer, type Maintenance } from '#lib/api.ts';
	import MaintenanceLabel from '#lib/components/MaintenanceLabel.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import { formatTime, playersOnline } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let servers = $state.raw<GameServer[]>();
	let maintenance = $state.raw<Maintenance | null>(null);
	let updatedAt = $state<string>();
	let problem = $state<string>();

	$effect(() =>
		startPolling({
			load: getGameServers,
			everyMs: 5_000,
			onResult: (result) => {
				if (result.status === 'available') {
					servers = result.servers;
					maintenance = result.maintenance;
					updatedAt = result.collectedAt;
					problem = undefined;
				} else {
					problem = 'The server is not sending readings right now.';
				}
			},
			onProblem: () => (problem = 'The backend is not responding.')
		})
	);
</script>

<svelte:head><title>Game Servers · Qihuahua VM</title></svelte:head>

<header class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
	<h1 class="text-2xl font-semibold">Game Servers</h1>
	{#if updatedAt}
		<p class="text-sm text-muted">Updated {formatTime(updatedAt)}</p>
	{/if}
</header>

{#if problem}
	<ProblemNotice text={problem} />
{/if}

{#if maintenance}
	<MaintenanceLabel {maintenance} />
{/if}

{#if servers}
	<ul class={['space-y-3', problem && 'opacity-60']}>
		{#each servers as server (server.id)}
			<li>
				<a
					href={resolve('/(dashboard)/game-servers/[id]', { id: server.id })}
					class="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 hover:bg-line"
				>
					<div class="min-w-0 flex-1">
						<h2 class="font-semibold">{server.name}</h2>
						<p class="mt-1 text-sm text-muted">
							{server.state === 'running'
								? playersOnline(server.players)
								: server.state === 'not-joinable'
									? 'Nobody can join right now'
									: 'Not accepting players'}
						</p>
					</div>
					<ServiceStatus state={server.state} />
					<ChevronRight size={18} />
				</a>
			</li>
		{/each}
	</ul>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
