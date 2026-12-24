const VISIBLE_MS = 4_000;
/** Problems stay longer, so there is time to read them. */
const PROBLEM_VISIBLE_MS = 10_000;

interface Toast {
	text: string;
	kind: 'success' | 'problem';
}

let current = $state.raw<Toast>();
let timer: ReturnType<typeof setTimeout> | undefined;

export const toast = {
	get current() {
		return current;
	},
	/** Shows a short message. A new one replaces the old one. */
	show(text: string, kind: Toast['kind'] = 'success') {
		clearTimeout(timer);
		current = { text, kind };
		timer = setTimeout(
			() => (current = undefined),
			kind === 'problem' ? PROBLEM_VISIBLE_MS : VISIBLE_MS
		);
	}
};
