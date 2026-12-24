<script lang="ts">
	import type { Component } from 'svelte';

	interface Props {
		label: string;
		icon: Component<{ size?: number }>;
		/** Null shows "Unavailable". */
		value: string | null;
		detail?: string | null;
		/** Adds a meter from 0 to 100. */
		percent?: number | null;
	}

	let { label, icon: Icon, value, detail, percent }: Props = $props();
</script>

<section class="rounded-xl border border-line bg-surface p-5">
	<h2 class="flex items-center gap-2 text-sm text-muted">
		<Icon size={16} />
		{label}
	</h2>
	{#if value === null}
		<p class="mt-3 text-xl text-muted">Unavailable</p>
	{:else}
		<p class="mt-3 text-3xl font-semibold">{value}</p>
	{/if}
	{#if percent != null}
		<div
			class="mt-4 h-2 overflow-hidden rounded bg-accent/20"
			role="meter"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(percent)}
		>
			<div class="h-full rounded-r bg-accent" style:width="{Math.min(percent, 100)}%"></div>
		</div>
	{/if}
	{#if detail}
		<p class="mt-3 text-sm text-muted">{detail}</p>
	{/if}
</section>
