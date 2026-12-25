<script lang="ts">
	import Database from '@lucide/svelte/icons/database';
	import MemoryStick from '@lucide/svelte/icons/memory-stick';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import { getGameMemory, type GameMemory } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let { id }: { id: string } = $props();

	let memory = $state.raw<GameMemory>();
	let problem = $state(false);

	$effect(() =>
		startPolling({
			load: () => getGameMemory(id),
			everyMs: 10_000,
			onResult: (result) => {
				memory = result;
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	const growth = $derived(
		memory?.memoryBytes && memory.startMemoryBytes
			? memory.memoryBytes - memory.startMemoryBytes
			: null
	);
</script>

<section class="mt-8" aria-labelledby="game-memory">
	<h2 id="game-memory" class="text-lg font-semibold">Memory details</h2>
	<p class="mt-1 mb-4 text-sm text-muted">
		Only you can see this. Growth that keeps rising for days is the sign that a restart would help.
		Cache is not: Linux frees it by itself.
	</p>
	{#if problem}
		<ProblemNotice text="Could not load the memory details." />
	{/if}
	{#if memory}
		<div class={['grid gap-4 sm:grid-cols-2 xl:grid-cols-3', problem && 'opacity-60']}>
			<StatCard
				label="Growth since the last start"
				icon={TrendingUp}
				value={growth === null ? null : `${growth < 0 ? '−' : '+'}${formatBytes(Math.abs(growth))}`}
				detail={memory.startMemoryBytes === null
					? 'needs readings from 10 to 40 minutes after a start, within the past 7 days'
					: `from ${formatBytes(memory.startMemoryBytes)} soon after it started`}
			/>
			<StatCard
				label="Game memory"
				icon={MemoryStick}
				value={memory.memoryBytes === null ? null : formatBytes(memory.memoryBytes)}
				detail="freed only by a restart"
			/>
			<StatCard
				label="File cache"
				icon={Database}
				value={memory.cacheBytes === null ? null : formatBytes(memory.cacheBytes)}
				detail="copies of the game's files, freed when needed"
			/>
		</div>
	{:else if !problem}
		<p class="text-muted">Loading…</p>
	{/if}
</section>
