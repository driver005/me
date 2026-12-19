import { createAmbientPad } from '$lib/util/ambient-audio';

export const SITE_MUSIC_URL = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
export const SITE_MUSIC_CREDIT = 'SoundHelix Song 1 by T. Schürger (soundhelix.com)';
export const SITE_INTRO_KEY = 'site-intro-seen-v1';

export interface SiteMusicState {
	started: boolean;
	playing: boolean;
	blocked: boolean;
	muted: boolean;
	fallback: boolean;
	level: number;
}

type Listener = (state: SiteMusicState) => void;

const TARGET_VOLUME = 0.32;
const listeners = new Set<Listener>();
let audio: HTMLAudioElement | null = null;
let audioCtx: AudioContext | null = null;
let fallbackPad: ReturnType<typeof createAmbientPad> | null = null;
let volumeRaf = 0;
let musicLevel = 1;
let state: SiteMusicState = {
	started: false,
	playing: false,
	blocked: false,
	muted: false,
	fallback: false,
	level: 1
};

function snapshot(): SiteMusicState {
	return { ...state };
}

function emit(): void {
	const copy = snapshot();
	listeners.forEach((listener) => listener(copy));
}

function ensureAudio(): HTMLAudioElement | null {
	if (typeof window === 'undefined') return null;
	if (audio) return audio;
	try {
		state.muted = window.localStorage.getItem('site-muted') === '1';
	} catch {
		/* storage unavailable */
	}
	audio = new Audio(SITE_MUSIC_URL);
	audio.loop = true;
	audio.preload = 'auto';
	audio.volume = 0;
	audio.muted = state.muted;
	audio.addEventListener('playing', () => {
		state.playing = true;
		state.blocked = false;
		emit();
	});
	audio.addEventListener('pause', () => {
		state.playing = false;
		emit();
	});
	audio.addEventListener('error', () => {
		startFallback();
	});
	return audio;
}

function startFallback(): void {
	if (fallbackPad || typeof window === 'undefined') return;
	fallbackPad = createAmbientPad();
	fallbackPad.start();
	state.fallback = true;
	state.playing = true;
	state.blocked = false;
	emit();
}

function fadeAudioTo(target: number, durationMs: number): void {
	if (!audio) return;
	if (volumeRaf) cancelAnimationFrame(volumeRaf);
	if (durationMs <= 0) {
		audio.volume = Math.max(0, Math.min(1, target));
		return;
	}
	const startVolume = audio.volume;
	const start = performance.now();
	const step = (now: number) => {
		if (!audio) return;
		const t = Math.min(1, (now - start) / durationMs);
		const eased = 1 - Math.pow(1 - t, 3);
		audio.volume = Math.max(0, Math.min(1, startVolume + (target - startVolume) * eased));
		if (t < 1) volumeRaf = requestAnimationFrame(step);
		else volumeRaf = 0;
	};
	volumeRaf = requestAnimationFrame(step);
}

export function initSiteMusic(): void {
	if (typeof window === 'undefined') return;
	ensureAudio();
}

export function setSiteMusicLevel(level: number, rampMs = 160): void {
	musicLevel = Math.max(0, Math.min(1, level));
	state.level = musicLevel;
	if (audio && state.playing) {
		fadeAudioTo(TARGET_VOLUME * musicLevel, rampMs);
	}
	emit();
}

export function startSiteMusic(fadeInMs = 1400): void {
	if (typeof window === 'undefined') return;
	const el = ensureAudio();
	if (!el) return;
	state.started = true;
	emit();
	el.muted = state.muted;
	const playPromise = el.play();
	const beginFade = () => {
		state.blocked = false;
		state.playing = true;
		emit();
		fadeAudioTo(TARGET_VOLUME * musicLevel, fadeInMs);
	};
	if (playPromise) {
		playPromise.then(beginFade).catch((error: DOMException) => {
			if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
				state.blocked = true;
				state.playing = false;
				emit();
			} else {
				startFallback();
			}
		});
	} else {
		beginFade();
	}
}

export function unlockSiteMusic(): void {
	startSiteMusic(900);
	if (typeof window !== 'undefined' && audioCtx?.state === 'suspended') {
		void audioCtx.resume().catch(() => {});
	}
}

export function toggleSiteMuted(): void {
	state.muted = !state.muted;
	try {
		window.localStorage.setItem('site-muted', state.muted ? '1' : '0');
	} catch {
		/* storage unavailable */
	}
	if (audio) {
		audio.muted = state.muted;
		if (!state.muted && audio.paused && state.started) {
			startSiteMusic(500);
		}
	}
	if (state.muted && fallbackPad) {
		fallbackPad.stop();
		fallbackPad = null;
		state.fallback = false;
		state.playing = false;
	}
	emit();
}

export function subscribeSiteMusic(listener: Listener): () => void {
	listeners.add(listener);
	listener(snapshot());
	return () => listeners.delete(listener);
}

export function getSiteMusicState(): SiteMusicState {
	return snapshot();
}

/** Play one short synthesized note during the intro melody animation. */
export function playIntroNote(frequency: number, duration = 0.28): void {
	if (typeof window === 'undefined' || state.muted) return;
	const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
	if (!Ctx) return;
	if (!audioCtx) audioCtx = new Ctx();
	if (audioCtx.state === 'suspended') {
		void audioCtx.resume().catch(() => {});
	}
	const now = audioCtx.currentTime;
	const oscillator = audioCtx.createOscillator();
	const gain = audioCtx.createGain();
	oscillator.type = 'triangle';
	oscillator.frequency.setValueAtTime(frequency, now);
	oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.003, now + duration);
	gain.gain.setValueAtTime(0.0001, now);
	gain.gain.exponentialRampToValueAtTime(0.085, now + 0.018);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
	oscillator.connect(gain);
	gain.connect(audioCtx.destination);
	oscillator.start(now);
	oscillator.stop(now + duration + 0.04);
	oscillator.addEventListener('ended', () => {
		oscillator.disconnect();
		gain.disconnect();
	});
}
