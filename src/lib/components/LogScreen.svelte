<script lang="ts">
	import { tick } from 'svelte';
	import type { LogEntry, LogPage } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import { formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	interface Props {
		label: string;
		load: (instance: string | undefined, afterId: number) => Promise<LogPage>;
		showTimes?: boolean;
		class?: string;
	}

	let { label, load, showTimes = true, class: height = 'h-[65vh]' }: Props = $props();

	const MAX_ENTRIES = 500;

	let entries = $state.raw<LogEntry[]>([]);
	let loaded = $state(false);
	let problem = $state(false);
	let screen = $state<HTMLElement>();
	let instance: string | undefined;
	let lastId = 0;

	async function showNew(page: LogPage) {
		const restarted = page.instance !== instance;
		instance = page.instance;
		problem = false;
		loaded = true;
		if (!restarted && page.entries.length === 0) return;

		// Follow new lines only if the reader is already at the bottom.
		const atBottom = !screen || screen.scrollHeight - screen.scrollTop - screen.clientHeight < 40;
		entries = (restarted ? page.entries : [...entries, ...page.entries]).slice(-MAX_ENTRIES);
		lastId = entries.at(-1)?.id ?? 0;
		await tick();
		if (atBottom) screen?.scrollTo({ top: screen.scrollHeight });
	}

	$effect(() =>
		startPolling({
			load: () => load(instance, lastId),
			everyMs: 2_000,
			onResult: (page) => void showNew(page),
			onProblem: () => (problem = true)
		})
	);

	const levels = {
		info: { label: '', color: '' },
		warning: { label: 'Warning', color: 'text-warning' },
		error: { label: 'Error', color: 'text-critical' }
	};
</script>

{#if problem}
	<ProblemNotice text="The backend is not responding." />
{/if}

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={screen}
	class={['overflow-y-auto rounded-xl border border-line bg-surface p-4 font-mono text-sm', height]}
	role="log"
	aria-label={label}
	tabindex="0"
>
	{#each entries as { id, at, level, text } (id)}
		<p class="py-0.5 break-words whitespace-pre-wrap">
			{#if showTimes}<span class="mr-2 text-muted">{formatTime(at)}</span>{/if}
			{#if levels[level].label}<span class="mr-2 {levels[level].color}">
					{levels[level].label}
				</span>{/if}{text}
		</p>
	{:else}
		<p class="text-muted">{loaded ? 'No messages yet.' : 'Loading…'}</p>
	{/each}
</div>
