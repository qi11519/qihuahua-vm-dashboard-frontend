<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { getGameOutages, type GameOutage, type GameServer } from '#lib/api.ts';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import { formatDuration, formatShortDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	/** "now" is when the readings were taken. */
	let { server, now }: { server: GameServer; now: number } = $props();

	let outages = $state.raw<GameOutage[]>();

	$effect(() => {
		const id = server.id;
		return startPolling({
			load: () => getGameOutages(id),
			everyMs: 60_000,
			onResult: (result) => (outages = result.outages),
			// Shows "Unavailable" rather than an old answer.
			onProblem: () => (outages = undefined)
		});
	});

	const since = (time: string) => formatDuration(Math.max(0, now - Date.parse(time)) / 1000);

	function describeDowntime(list: GameOutage[] | undefined): string {
		if (!list) return 'Unavailable';
		const last = list[0];
		if (!last) return 'None in the past 30 days';
		if (!last.endedAt) return `Down now, for ${since(last.startedAt)}`;
		const seconds = (Date.parse(last.endedAt) - Date.parse(last.startedAt)) / 1000;
		const planned = last.planned ? ', planned maintenance' : '';
		return `${since(last.endedAt)} ago, for ${formatShortDuration(seconds)}${planned}`;
	}

	const facts = $derived([
		{ label: 'Running for', value: server.runningSince && since(server.runningSince) },
		{ label: 'Last world save', value: server.lastSavedAt && formatTime(server.lastSavedAt) },
		{
			label: 'Last world backup',
			value: server.lastBackedUpAt && `${since(server.lastBackedUpAt)} ago`
		},
		{ label: 'Last downtime', value: describeDowntime(outages) }
	]);
</script>

<section
	class="mt-3 rounded-xl border border-line bg-surface"
	aria-labelledby="game-panel-{server.id}"
>
	<div class="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5">
		<h2 id="game-panel-{server.id}" class="font-semibold">{server.name}</h2>
		<ServiceStatus state={server.state} />
		<a
			href={resolve('/(dashboard)/game-servers/[id]', { id: server.id })}
			class="ml-auto flex items-center gap-1 text-sm text-muted hover:text-ink"
		>
			Details <ChevronRight size={16} />
		</a>
	</div>
	<div class="grid gap-4 px-4 py-3 md:grid-cols-2">
		<div class="min-w-0">
			<h3 class="text-sm text-muted">Playing now</h3>
			{#if server.players?.length}
				<ul class="mt-2 flex flex-wrap gap-2">
					<!-- Two players can share a name, so the position is the key. -->
					{#each server.players as name, index (index)}
						<li class="max-w-full rounded-full bg-line px-3 py-0.5 text-sm wrap-anywhere">
							{name}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="mt-1">{server.players ? 'Nobody is online' : 'Unavailable'}</p>
			{/if}
		</div>
		<dl class="grid grid-cols-[auto_1fr] content-start gap-x-6 gap-y-1 text-sm">
			{#each facts as { label, value } (label)}
				<dt class="text-muted">{label}</dt>
				<dd>{value || 'Unavailable'}</dd>
			{/each}
		</dl>
	</div>
</section>
