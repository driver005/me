import type { RoomSceneData } from '../types/room';

export const ROOM_SCENE: RoomSceneData = {
	path: '/room',
	loadingColor: '#D9CAD1',
	camera: {
		fov: 55,
		near: 0.1,
		far: 1000,
		position: [3.5, 3, 2.5]
	},
	controls: {
		target: [0, 0.5, -0.5],
		dampingFactor: 0.05,
		minDistance: 3,
		maxDistance: 10,
		minPolarAngle: 0,
		maxPolarAngle: Math.PI / 2,
		minAzimuthAngle: 0,
		maxAzimuthAngle: Math.PI / 2
	}
};
