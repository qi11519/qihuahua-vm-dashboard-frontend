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

<span class="flex items-center gap-2 text-sm">
	<span class={look.color}><Icon size={16} /></span>
	{look.label}
</span>
