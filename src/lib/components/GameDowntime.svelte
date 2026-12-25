<script lang="ts">
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Power from '@lucide/svelte/icons/power';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { getGameOutages, type GameOutage } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import { formatShortDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let { id }: { id: string } = $props();

	const FEW = 5;

	let outages = $state.raw<GameOutage[]>();
	let loadedAt = $state(0);
	let problem = $state(false);
	let showAll = $state(false);

	$effect(() =>
		startPolling({
			load: () => getGameOutages(id),
			everyMs: 60_000,
			onResult: (result) => {
				outages = result.outages;
				loadedAt = Date.now();
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	function look({ endedAt, planned }: GameOutage) {
		if (planned) return { icon: Wrench, color: 'text-good' };
		return endedAt
			? { icon: Power, color: 'text-muted' }
			: { icon: CircleX, color: 'text-critical' };
	}

	const downFor = ({ startedAt, endedAt }: GameOutage) =>
		formatShortDuration(
			((endedAt ? Date.parse(endedAt) : loadedAt) - Date.parse(startedAt)) / 1000
		);
</script>

<section class="mt-6" aria-labelledby="downtime">
	<h2 id="downtime" class="mb-3 text-lg font-semibold">Recent downtime</h2>
	{#if problem}
		<ProblemNotice text="Could not load the downtime." />
	{/if}
	{#if outages}
		<div class={['rounded-xl border border-line bg-surface', problem && 'opacity-60']}>
			{#if outages.length === 0}
				<p class="px-4 py-2 text-muted">No downtime recorded in the past 30 days</p>
			{:else}
				<Timeline
					items={showAll ? outages : outages.slice(0, FEW)}
					point={(outage: GameOutage) => ({
						id: outage.startedAt,
						at: outage.startedAt,
						...look(outage)
					})}
				>
					{#snippet children(outage: GameOutage)}
						<p class={[!outage.endedAt && !outage.planned && 'text-critical']}>
							{outage.endedAt ? 'Down for' : 'Down now,'}
							{downFor(outage)}
						</p>
						{#if outage.planned || outage.endedAt}
							<p class="text-muted">
								{[
									outage.planned && 'Planned maintenance',
									outage.endedAt && `Back at ${formatTime(outage.endedAt)}`
								]
									.filter(Boolean)
									.join(' · ')}
							</p>
						{/if}
					{/snippet}
				</Timeline>
				{#if outages.length > FEW}
					<button
						onclick={() => (showAll = !showAll)}
						class="w-full cursor-pointer border-t border-line px-4 py-2 text-sm text-muted hover:text-ink"
					>
						{showAll ? 'Show fewer' : `Show all ${outages.length}`}
					</button>
				{/if}
			{/if}
		</div>
	{/if}
</section>
