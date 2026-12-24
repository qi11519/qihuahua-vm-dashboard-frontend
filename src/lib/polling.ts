import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { ApiError } from './api.ts';

interface PollingOptions<Result> {
	load: () => Promise<Result>;
	everyMs: number;
	onResult: (result: Result) => void;
	onProblem: () => void;
}

/** Loads now, then again after each interval. Returns a function that stops it. */
export function startPolling<Result>({
	load,
	everyMs,
	onResult,
	onProblem
}: PollingOptions<Result>): () => void {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let active = true;

	async function refresh() {
		try {
			const result = await load();
			if (!active) return;
			onResult(result);
		} catch (error) {
			if (!active) return;
			if (error instanceof ApiError && error.status === 401) {
				await goto(resolve('/login'));
				return;
			}
			onProblem();
		}
		timer = setTimeout(() => void refresh(), everyMs);
	}

	void refresh();
	return () => {
		active = false;
		clearTimeout(timer);
	};
}
