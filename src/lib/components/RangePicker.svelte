<script lang="ts">
	import type { HistoryRange } from '#lib/api.ts';

	let { value = $bindable() }: { value: HistoryRange } = $props();

	const ranges: { id: HistoryRange; label: string }[] = [
		{ id: '1h', label: '1 hour' },
		{ id: '24h', label: '24 hours' },
		{ id: '7d', label: '7 days' }
	];
</script>

<div
	class="flex rounded-lg border border-line bg-surface p-1 text-sm"
	role="group"
	aria-label="Period"
>
	{#each ranges as { id, label } (id)}
		<button
			onclick={() => (value = id)}
			aria-pressed={value === id}
			class={['cursor-pointer rounded-md px-3 py-1', value === id ? 'bg-accent/15' : 'text-muted']}
		>
			{label}
		</button>
	{/each}
</div>
