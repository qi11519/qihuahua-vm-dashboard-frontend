<script lang="ts" generics="Item">
	import type { Component, Snippet } from 'svelte';
	import { formatClock, formatDay } from '#lib/format.ts';

	interface Point {
		id: string | number;
		at: string;
		icon: Component<{ size?: number }>;
		/** A text colour class. The text beside the point must say the same in words. */
		color: string;
		spinning?: boolean;
	}

	interface Props {
		items: Item[];
		point: (item: Item) => Point;
		children: Snippet<[Item]>;
	}

	let { items, point, children }: Props = $props();

	const entries = $derived(items.map((item) => ({ item, ...point(item) })));
</script>

<ol class="px-4 py-3">
	{#each entries as { item, id, at, icon: Icon, color, spinning }, index (id)}
		<li class="flex gap-3">
			<time
				datetime={at}
				class="w-22 shrink-0 text-right text-sm text-muted tabular-nums max-sm:hidden"
			>
				{formatDay(Date.parse(at))}
				{formatClock(Date.parse(at))}
			</time>
			<div class="flex flex-col items-center">
				<span class={['my-0.5 shrink-0', color, spinning && 'motion-safe:animate-spin']}>
					<Icon size={16} />
				</span>
				{#if index < entries.length - 1}<span class="w-px flex-1 bg-line"></span>{/if}
			</div>
			<div class={['min-w-0 flex-1 text-sm', index < entries.length - 1 && 'pb-4']}>
				<time datetime={at} class="block text-xs text-muted sm:hidden">
					{formatDay(Date.parse(at))}
					{formatClock(Date.parse(at))}
				</time>
				{@render children(item)}
			</div>
		</li>
	{/each}
</ol>
