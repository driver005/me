<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { CenterCube } from '$lib/three/spiral/center-cube';
	import type { Scene } from '$lib/three/scene';

	let {
		color = '#e8ecf5',
		opaque = false
	}: { color?: string; opaque?: boolean } = $props();

	let stageEl: HTMLDivElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let failed = $state(false);

	onMount(() => {
		if (!canvasEl || !stageEl) return;

		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({
				canvas: canvasEl,
				alpha: true,
				antialias: true,
				powerPreference: 'high-performance'
			});
		} catch {
			failed = true;
			return;
		}

		renderer.setClearColor(0x000000, 0);
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		// AgX desaturates saturated reds to salmon; opaque cube keeps true vivid red.
		renderer.toneMapping = opaque ? THREE.NoToneMapping : THREE.AgXToneMapping;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
		camera.position.set(0, 0, 5.4);

		// Reuse the exact spinning glass cube from the start page (`/`) as a placeholder
		// for the future 3D scan/model of Adrian. CenterCube only reads `renderer`,
		// so a minimal scene-shaped wrapper is enough for its PMREM environment map.
		const cube = new CenterCube({ renderer } as unknown as Scene, 1.6, {
			color: new THREE.Color(color).getHex(),
			opaque
		});
		cube.mesh.position.set(0.02, 0.2, 0);
		cube.mesh.rotation.y = 0.58;
		scene.add(cube.mesh);

		const extraLights: THREE.Light[] = [];
		if (opaque) {
			const ambient = new THREE.AmbientLight(0xffffff, 0.32);
			const key = new THREE.DirectionalLight(0xffffff, 0.9);
			key.position.set(2.5, 3, 4);
			const fill = new THREE.DirectionalLight(0xffffff, 0.32);
			fill.position.set(-3, -1.5, 2);
			scene.add(ambient, key, fill);
			extraLights.push(ambient, key, fill);
		}

		const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		let reduced = reducedQuery.matches;
		let visible = true;
		let raf = 0;
		let last = 0;

		const renderFrame = () => renderer.render(scene, camera);

		const resize = () => {
			const rect = stageEl?.getBoundingClientRect();
			const width = Math.max(1, Math.round(rect?.width ?? 1));
			const height = Math.max(1, Math.round(rect?.height ?? 1));
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
			if (!raf) renderFrame();
		};

		const loop = (now: number) => {
			if (!visible || reduced) {
				raf = 0;
				return;
			}
			const delta = Math.min(0.05, Math.max(0, (now - last) / 1000));
			last = now;
			cube.spin(delta);
			renderFrame();
			raf = requestAnimationFrame(loop);
		};

		const start = () => {
			if (raf || reduced || !visible || document.hidden) return;
			last = performance.now();
			raf = requestAnimationFrame(loop);
		};

		const stop = () => {
			if (raf) {
				cancelAnimationFrame(raf);
				raf = 0;
			}
		};

		const onReducedChange = () => {
			reduced = reducedQuery.matches;
			if (reduced) {
				stop();
				renderFrame();
			} else {
				start();
			}
		};

		const onVisibilityChange = () => {
			if (document.hidden) stop();
			else start();
		};

		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(stageEl);

		let intersectionObserver: IntersectionObserver | null = null;
		if ('IntersectionObserver' in window) {
			intersectionObserver = new IntersectionObserver((entries) => {
				visible = entries.some((entry) => entry.isIntersecting);
				if (visible) start();
				else stop();
			});
			intersectionObserver.observe(stageEl);
		}

		reducedQuery.addEventListener('change', onReducedChange);
		document.addEventListener('visibilitychange', onVisibilityChange);

		resize();
		renderFrame();
		start();

		return () => {
			stop();
			resizeObserver.disconnect();
			intersectionObserver?.disconnect();
			reducedQuery.removeEventListener('change', onReducedChange);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			extraLights.forEach((light) => scene.remove(light));
			cube.dispose();
			renderer.dispose();
			try {
				renderer.forceContextLoss();
			} catch {
				/* best-effort cleanup */
			}
		};
	});
</script>

<div class="cube-stage" bind:this={stageEl} aria-hidden="true">
	{#if !failed}
		<canvas class="cube-canvas" bind:this={canvasEl}></canvas>
	{:else}
		<div class="cube-fallback"></div>
	{/if}
</div>

<style>
	.cube-stage {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.cube-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.cube-fallback {
		position: absolute;
		left: 66%;
		top: 50%;
		width: 74px;
		height: 74px;
		border-radius: 14px;
		background: linear-gradient(135deg, #f7f5ff 0%, #b9b2ff 45%, #f894c0 100%);
		box-shadow:
			0 14px 30px rgba(0, 0, 0, 0.25),
			inset 0 2px 2px rgba(255, 255, 255, 0.8);
		transform: translate(-50%, -50%) rotate(-18deg) skewY(-8deg);
	}
</style>
