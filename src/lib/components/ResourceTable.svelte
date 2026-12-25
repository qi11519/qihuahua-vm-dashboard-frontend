<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import { getResources, type ResourceUse } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import { formatBytes, formatPercent, orNoReading } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import { nextSorting, sortServices, type SortKey, type Sorting } from '#lib/sort.ts';

	let services = $state.raw<ResourceUse[] | null>();
	let problem = $state(false);
	let showAll = $state(false);
	let search = $state('');
	let sorting = $state.raw<Sorting>({ key: 'memoryBytes', descending: true });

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
	const columns: { key: SortKey; label: string }[] = [
		{ key: 'name', label: 'Service' },
		{ key: 'memoryBytes', label: 'Memory' },
		{ key: 'cacheBytes', label: 'Cache' },
		{ key: 'cpuPercent', label: 'CPU' }
	];
	const found = $derived(sortServices(services ?? [], sorting, search));
	const rows = $derived(showAll || search.trim() ? found : found.slice(0, SHORT_LIST));
	const largest = $derived(Math.max(1, ...(services ?? []).map((item) => item.memoryBytes)));
</script>

<section class="mt-3 rounded-xl border border-line bg-surface" aria-labelledby="resources">
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 text-sm"
	>
		<h3 id="resources" class="text-muted">Memory and CPU by service</h3>
		<input
			type="search"
			bind:value={search}
			placeholder="Search services"
			aria-label="Search services"
			class="w-44 rounded-lg border border-line bg-page px-3 py-1 placeholder:text-muted"
		/>
	</div>
	{#if problem}
		<div class="px-4 pt-3"><ProblemNotice text="Could not load the services." /></div>
	{/if}
	{#if services}
		<div class={['overflow-x-auto', problem && 'opacity-60']}>
			<table class="w-full text-left text-sm tabular-nums">
				<thead class="text-muted">
					<tr>
						{#each columns as { key, label } (key)}
							{@render heading(key, label)}
						{/each}
					</tr>
				</thead>
				<tbody class="divide-y divide-line border-t border-line">
					{#each rows as { id, name, memoryBytes, cacheBytes, cpuPercent } (id)}
						<tr>
							<td class="py-1.5 pl-4 break-words">{name}</td>
							<td class="px-3 py-1.5 whitespace-nowrap">
								<div class="flex items-center justify-end gap-3">
									<div class="hidden h-1.5 w-28 rounded bg-accent/20 sm:block lg:w-56">
										<div
											class="h-full rounded-r bg-accent"
											style:width="{(memoryBytes / largest) * 100}%"
										></div>
									</div>
									<span class="min-w-16 text-right">{formatBytes(memoryBytes)}</span>
								</div>
							</td>
							<td class="px-3 py-1.5 text-right whitespace-nowrap">{formatBytes(cacheBytes)}</td>
							<td class="py-1.5 pr-4 pl-3 text-right whitespace-nowrap">
								{orNoReading(cpuPercent, formatPercent)}
							</td>
						</tr>
					{:else}
						<tr><td colspan="4" class="px-4 py-2 text-muted">No service matches.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if !search.trim() && services.length > SHORT_LIST}
			<button
				class="w-full cursor-pointer border-t border-line px-4 py-2 text-left text-sm text-muted hover:text-ink"
				onclick={() => (showAll = !showAll)}
			>
				{showAll ? 'Show fewer' : `Show all ${services.length}`}
			</button>
		{/if}
	{:else if services === null}
		<p class="px-4 py-2 text-muted">Unavailable</p>
	{:else if !problem}
		<p class="px-4 py-2 text-muted">Loading…</p>
	{/if}
</section>

{#snippet heading(key: SortKey, label: string)}
	<th
		scope="col"
		class={['font-normal', key === 'name' ? 'pl-2' : 'text-right', key === 'cpuPercent' && 'pr-2']}
		aria-sort={sorting.key !== key ? undefined : sorting.descending ? 'descending' : 'ascending'}
	>
		<button
			class={[
				'inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1.5 hover:text-ink',
				sorting.key === key && 'text-ink'
			]}
			onclick={() => (sorting = nextSorting(sorting, key))}
		>
			{label}
			{#if sorting.key === key}
				{#if sorting.descending}<ArrowDown size={14} />{:else}<ArrowUp size={14} />{/if}
			{/if}
		</button>
	</th>
{/snippet}
