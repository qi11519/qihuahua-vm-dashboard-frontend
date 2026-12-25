<script lang="ts">
	import { getResources, type ResourceUse } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import { formatBytes, formatPercent, orNoReading } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let services = $state.raw<ResourceUse[] | null>();
	let problem = $state(false);
	let showAll = $state(false);

	$effect(() =>
		startPolling({
			load: getResources,
			everyMs: 5_000,
			onResult: (result) => {
				services = result;
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	const SHORT_LIST = 8;
	const rows = $derived(showAll ? services : services?.slice(0, SHORT_LIST));
	const largest = $derived(services?.[0]?.memoryBytes || 1);
</script>

<section class="mt-4 rounded-xl border border-line bg-surface" aria-labelledby="resources">
	<h3 id="resources" class="border-b border-line px-5 py-4 text-sm text-muted">
		Memory and CPU by service
	</h3>
	{#if problem}
		<div class="px-5 pt-4"><ProblemNotice text="Could not load the services." /></div>
	{/if}
	{#if rows && services}
		<div class={['overflow-x-auto', problem && 'opacity-60']}>
			<table class="w-full text-left text-sm tabular-nums">
				<thead class="text-muted">
					<tr>
						<th scope="col" class="py-3 pl-5 font-normal">Service</th>
						<th scope="col" class="px-3 py-3 text-right font-normal">Memory</th>
						<th scope="col" class="px-3 py-3 text-right font-normal">Cache</th>
						<th scope="col" class="py-3 pr-5 text-right font-normal">CPU</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-line border-t border-line">
					{#each rows as { id, name, memoryBytes, cacheBytes, cpuPercent } (id)}
						<tr>
							<td class="w-full py-3 pl-5 break-words">
								{name}
								<div
									class="mt-2 h-1 rounded-r bg-accent"
									style:width="{(memoryBytes / largest) * 100}%"
								></div>
							</td>
							<td class="px-3 py-3 text-right whitespace-nowrap">{formatBytes(memoryBytes)}</td>
							<td class="px-3 py-3 text-right whitespace-nowrap">{formatBytes(cacheBytes)}</td>
							<td class="py-3 pr-5 text-right whitespace-nowrap">
								{orNoReading(cpuPercent, formatPercent)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if services.length > SHORT_LIST}
			<button
				class="w-full cursor-pointer border-t border-line px-5 py-3 text-left text-sm text-muted hover:text-ink"
				onclick={() => (showAll = !showAll)}
			>
				{showAll ? 'Show fewer' : `Show all ${services.length}`}
			</button>
		{/if}
	{:else if services === null}
		<p class="px-5 py-4 text-muted">Unavailable</p>
	{:else if !problem}
		<p class="px-5 py-4 text-muted">Loading…</p>
	{/if}
</section>
