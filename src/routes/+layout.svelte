<script lang="ts">
	import './layout.css';
	import Toast from '#lib/components/Toast.svelte';
	import UpdateNotice from '#lib/components/UpdateNotice.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
<UpdateNotice />
<Toast />
