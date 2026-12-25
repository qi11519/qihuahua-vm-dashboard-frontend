<script lang="ts">
	import Database from '@lucide/svelte/icons/database';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import { getGameMemory, type GameMemory } from '#lib/api.ts';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let { id }: { id: string } = $props();

	let memory = $state.raw<GameMemory>();

	$effect(() =>
		startPolling({
			load: () => getGameMemory(id),
			everyMs: 10_000,
			onResult: (result) => (memory = result),
			// The page already says when the backend does not respond.
			onProblem: () => undefined
		})
	);

	const growth = $derived(
		memory?.memoryBytes && memory.startMemoryBytes
			? memory.memoryBytes - memory.startMemoryBytes
			: null
	);
</script>

{#if memory}
	<StatCard
		label="Memory growth"
		icon={TrendingUp}
		value={growth === null ? null : `${growth < 0 ? '−' : '+'}${formatBytes(Math.abs(growth))}`}
		detail={memory.startMemoryBytes === null
			? 'needs readings from 10 to 40 minutes after a start, within the past 7 days'
			: `since the last start. If it keeps rising for days, a restart helps`}
	/>
	<StatCard
		label="File cache"
		icon={Database}
		value={memory.cacheBytes === null ? null : formatBytes(memory.cacheBytes)}
		detail="freed by itself when needed, no restart required"
	/>
{/if}
