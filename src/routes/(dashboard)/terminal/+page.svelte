<script lang="ts">
	import { getLogs } from '#lib/api.ts';
	import LogScreen from '#lib/components/LogScreen.svelte';
</script>

<svelte:head><title>Terminal · Qihuahua VM</title></svelte:head>

<header class="mb-4">
	<h1 class="text-2xl font-semibold">Terminal</h1>
	<p class="mt-1 text-sm text-muted">
		Live messages from the backend since it last started. View only.
	</p>
</header>

<LogScreen label="Backend messages" load={getLogs} />
