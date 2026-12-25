<script lang="ts">
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import Wrench from '@lucide/svelte/icons/wrench';
	import type { Maintenance } from '#lib/api.ts';
	import { formatClock, formatDay } from '#lib/format.ts';

	let { maintenance }: { maintenance: Maintenance } = $props();

	const at = $derived(Date.parse(maintenance.at));
	const running = $derived(maintenance.state === 'running');
	const Icon = $derived(running ? Wrench : CalendarClock);
</script>

<div
	role="status"
	class={[
		'mb-4 flex items-start gap-3 rounded-xl border bg-surface px-4 py-2.5',
		running ? 'border-warning' : 'border-line'
	]}
>
	<span class={['mt-1 shrink-0', running ? 'text-warning' : 'text-muted']}><Icon size={16} /></span>
	<div>
		{#if running}
			<p class="font-semibold">Maintenance: software update</p>
			<p class="text-sm text-muted">
				Started at {formatClock(at)}. Game servers are paused and come back by themselves.
			</p>
		{:else}
			<p class="font-semibold">Maintenance planned: {formatDay(at)}, {formatClock(at)}</p>
			<p class="text-sm text-muted">
				Game servers pause for a software update. If someone is playing, it waits up to 3 days.
			</p>
		{/if}
	</div>
</div>
