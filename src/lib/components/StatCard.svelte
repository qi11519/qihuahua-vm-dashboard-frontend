<script lang="ts">
	import type { Component, ComponentProps } from 'svelte';
	import Sparkline from '#lib/components/Sparkline.svelte';

	interface Props {
		label: string;
		icon: Component<{ size?: number }>;
		/** Null shows "Unavailable". */
		value: string | null;
		detail?: string | null;
		/** Adds a meter from 0 to 100. */
		percent?: number | null;
		/** Adds a small line for the past hour. */
		trend?: Omit<ComponentProps<typeof Sparkline>, 'label'>;
	}

	let { label, icon: Icon, value, detail, percent, trend }: Props = $props();
</script>

<section class="min-w-0 rounded-xl border border-line bg-surface p-4 max-sm:p-3">
	<h2 class="flex items-center gap-2 text-sm text-muted">
		<Icon size={16} />
		{label}
	</h2>
	{#if value === null}
		<p class="mt-1.5 text-lg text-muted">Unavailable</p>
	{:else}
		<p class="mt-1.5 text-xl font-semibold sm:text-2xl">{value}</p>
	{/if}
	{#if percent != null}
		<div
			class="mt-2.5 h-1.5 overflow-hidden rounded bg-accent/20"
			role="meter"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(percent)}
		>
			<div class="h-full rounded-r bg-accent" style:width="{Math.min(percent, 100)}%"></div>
		</div>
	{/if}
	{#if trend}
		<Sparkline {label} {...trend} />
	{/if}
	{#if detail}
		<p class="mt-2 text-xs text-muted">{detail}</p>
	{/if}
</section>
