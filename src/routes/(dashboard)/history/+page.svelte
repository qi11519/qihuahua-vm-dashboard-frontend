<script lang="ts">
	import { getOutages, type OutageHistory, type OutageTarget } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import { formatShortDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let history = $state.raw<OutageHistory>();
	let problem = $state(false);
	let selected = $state<OutageTarget>();
	let loadedAt = $state(0);

	$effect(() =>
		startPolling({
			load: getOutages,
			everyMs: 15_000,
			onResult: (result) => {
				history = result;
				loadedAt = Date.now();
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	const targets: { id: OutageTarget; name: string }[] = [
		{ id: 'vm', name: 'VM' },
		{ id: 'website', name: 'Website' },
		{ id: 'backend', name: 'Backend' },
		{ id: 'corekeeper', name: 'Core Keeper' }
	];
	const names = Object.fromEntries(targets.map(({ id, name }) => [id, name]));

	const causes = {
		maintenance: 'Planned maintenance',
		updates: 'Ubuntu software update',
		release: 'New version released',
		crash: 'Stopped unexpectedly',
		reboot: 'VM was off or rebooted',
		vm: 'VM was off or rebooted',
		admin: 'Stopped from this dashboard',
		unknown: 'Unknown'
	};

	const MONTH_MS = 30 * 86_400_000;
	const downSeconds = (startedAt: string, endedAt: string | null) =>
		((endedAt ? Date.parse(endedAt) : loadedAt) - Date.parse(startedAt)) / 1000;

	const cards = $derived(
		targets.map(({ id, name }) => {
			const recent = (history?.outages ?? []).filter(
				(item) => item.target === id && Date.parse(item.startedAt) >= loadedAt - MONTH_MS
			);
			return {
				id,
				name,
				count: recent.length,
				isDown: recent.some((item) => !item.endedAt),
				seconds: recent.reduce(
					(sum, { startedAt, endedAt }) => sum + downSeconds(startedAt, endedAt),
					0
				)
			};
		})
	);
	const rows = $derived(
		(history?.outages ?? []).filter((item) => !selected || item.target === selected)
	);
</script>

<svelte:head><title>History · Qihuahua VM</title></svelte:head>

<header class="mb-6">
	<h1 class="text-2xl font-semibold">History</h1>
	<p class="mt-1 text-sm text-muted">
		Restarts and downtime over the past 90 days.
		{#if history?.recordedSince}Recorded since {formatTime(history.recordedSince)}.{/if}
	</p>
</header>

{#if problem}
	<ProblemNotice text="The backend is not responding." />
{/if}

{#if history}
	<div class={['grid grid-cols-2 gap-4 xl:grid-cols-4', problem && 'opacity-60']}>
		{#each cards as card (card.id)}
			<button
				aria-pressed={selected === card.id}
				onclick={() => (selected = selected === card.id ? undefined : card.id)}
				class="cursor-pointer rounded-xl border border-line bg-surface p-5 text-left hover:bg-line aria-pressed:border-accent"
			>
				<span class="block text-sm text-muted">{card.name}</span>
				<span class="mt-2 block text-2xl font-semibold">
					{card.count === 0 ? 'No stops' : `${card.count} ${card.count === 1 ? 'stop' : 'stops'}`}
				</span>
				<span class={['mt-1 block text-sm', card.isDown ? 'text-critical' : 'text-muted']}>
					{card.isDown ? 'Down now · ' : ''}{formatShortDuration(card.seconds)} down in 30 days
				</span>
			</button>
		{/each}
	</div>

	<section
		class={['mt-6 rounded-xl border border-line bg-surface', problem && 'opacity-60']}
		aria-labelledby="stops"
	>
		<h2 id="stops" class="border-b border-line px-5 py-4 text-sm text-muted">
			{selected ? `${names[selected]} stops` : 'All stops'}, newest first
		</h2>
		{#if rows.length === 0}
			<p class="px-5 py-4 text-muted">Nothing recorded.</p>
		{:else}
			<ul class="divide-y divide-line">
				{#each rows as { target, startedAt, endedAt, cause } (target + startedAt)}
					<li class="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4">
						<div>
							<p>{names[target]}</p>
							<p class="text-sm text-muted">
								{target === 'vm' && cause === 'admin'
									? 'Rebooted from this dashboard'
									: causes[cause]}
							</p>
						</div>
						<div class="sm:text-right">
							<p class={[!endedAt && 'text-critical']}>
								{endedAt ? 'Down for' : 'Down now,'}
								{formatShortDuration(downSeconds(startedAt, endedAt))}
							</p>
							<p class="text-sm text-muted">
								{formatTime(startedAt)}{endedAt ? ` to ${formatTime(endedAt)}` : ''}
							</p>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
	<p class="mt-4 text-sm text-muted">
		Backend and VM times can be about 10 seconds off. While the VM is off, everything on it is down
		too.
	</p>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
