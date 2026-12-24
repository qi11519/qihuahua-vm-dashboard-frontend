<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import LogOut from '@lucide/svelte/icons/log-out';
	import { logout } from '#lib/api.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let logoutFailed = $state(false);

	async function handleLogout() {
		logoutFailed = false;
		try {
			await logout();
			await goto(resolve('/login'));
		} catch {
			logoutFailed = true;
		}
	}
</script>

<div class="min-h-screen md:flex">
	<aside
		class="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:flex-col md:items-stretch md:border-r md:border-b-0 md:py-6"
	>
		<div class="flex items-center gap-4 md:flex-col md:items-stretch md:gap-6">
			<p class="font-semibold md:px-3">Qihuahua VM</p>
			<nav aria-label="Main">
				<a
					href={resolve('/(dashboard)/dashboard')}
					aria-current="page"
					class="flex items-center gap-2 rounded-lg bg-accent/15 px-3 py-2 text-sm"
				>
					<LayoutDashboard size={16} />
					Overview
				</a>
			</nav>
		</div>
		<div class="text-sm">
			<p class="hidden truncate px-3 pb-2 text-muted md:block">{data.session.username}</p>
			<button
				onclick={handleLogout}
				class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 hover:bg-line"
			>
				<LogOut size={16} />
				Log out
			</button>
			{#if logoutFailed}
				<p role="alert" class="px-3 pt-2">Could not log out. Try again.</p>
			{/if}
		</div>
	</aside>
	<main class="min-w-0 flex-1 p-4 md:p-8">
		{@render children()}
	</main>
</div>
