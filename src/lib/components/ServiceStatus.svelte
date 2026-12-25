<script lang="ts">
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import CircleStop from '@lucide/svelte/icons/circle-stop';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import type { GameState } from '#lib/api.ts';

	let { state }: { state: GameState } = $props();

	const looks = {
		running: { label: 'Running', icon: CircleCheck, color: 'text-good' },
		stopped: { label: 'Stopped', icon: CircleStop, color: 'text-muted' },
		failed: { label: 'Failed', icon: CircleX, color: 'text-critical' },
		'not-joinable': { label: 'Not joinable', icon: CircleX, color: 'text-critical' },
		changing: { label: 'Changing', icon: LoaderCircle, color: 'text-warning' },
		'not-installed': { label: 'Not installed', icon: CircleHelp, color: 'text-muted' },
		unknown: { label: 'Unknown', icon: CircleHelp, color: 'text-muted' }
	};
	const look = $derived(looks[state]);
	const Icon = $derived(look.icon);
</script>

<span
	class={[
		'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-current/40 bg-current/10 py-0.5 pr-3 pl-2 text-sm font-medium whitespace-nowrap',
		look.color
	]}
>
	<span class={[state === 'changing' && 'motion-safe:animate-spin']}><Icon size={14} /></span>
	<!-- A little lighter than the icon, so it stays easy to read. -->
	<span class="text-[color-mix(in_oklab,currentColor_75%,white)]">{look.label}</span>
</span>
