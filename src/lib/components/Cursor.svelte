<script lang="ts">
	import { onMount } from 'svelte';

	let pointerX = $state(-100);
	let pointerY = $state(-100);
	let pointerVisible = $state(false);
	let pointerDown = $state(false);

	function onPointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		pointerX = event.clientX;
		pointerY = event.clientY;
		pointerVisible = true;
	}

	function onPointerDown(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		pointerX = event.clientX;
		pointerY = event.clientY;
		pointerVisible = true;
		pointerDown = true;
	}

	function onPointerUp(): void {
		pointerDown = false;
	}

	function onPointerLeave(): void {
		pointerVisible = false;
		pointerDown = false;
	}

	onMount(() => {
		window.addEventListener('pointermove', onPointerMove);
		window.addEventListener('pointerdown', onPointerDown);
		window.addEventListener('pointerup', onPointerUp);
		document.documentElement.addEventListener('pointerleave', onPointerLeave);
		return () => {
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('pointerdown', onPointerDown);
			window.removeEventListener('pointerup', onPointerUp);
			document.documentElement.removeEventListener('pointerleave', onPointerLeave);
		};
	});
</script>

<div
	class="ui-cursor"
	class:is-visible={pointerVisible}
	class:is-down={pointerDown}
	style={`transform:translate3d(${pointerX}px,${pointerY}px,0) scale(${pointerDown ? 0.86 : 1});`}
	aria-hidden="true"
>
	<svg viewBox="0 0 24 24" width="26" height="26" fill="none">
		<path
			d="M4 2.5 L4 19 L8.6 14.7 L11.8 21.5 L14.6 20.2 L11.4 13.6 L17.8 13.6 Z"
			fill="var(--site-live, #ff3b30)"
			stroke="var(--site-text, #f7f5ee)"
			stroke-width="1.4"
			stroke-linejoin="round"
		/>
	</svg>
</div>

<style>
	:global(*),
	:global(*::before),
	:global(*::after) {
		cursor: none !important;
	}

	.ui-cursor {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 10000;
		width: 26px;
		height: 26px;
		margin: -2px 0 0 -4px;
		transform-origin: 4px 2px;
		opacity: 0;
		pointer-events: none;
		transition: opacity 120ms linear;
		will-change: transform;
	}

	.ui-cursor.is-visible {
		opacity: 1;
	}

	.ui-cursor svg {
		display: block;
		filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
	}

	@media (pointer: coarse) {
		:global(*),
		:global(*::before),
		:global(*::after) {
			cursor: auto !important;
		}

		.ui-cursor {
			display: none;
		}
	}
</style>
