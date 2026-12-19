export interface RoomSceneData {
	path: string;
	loadingColor: string;
	camera: {
		fov: number;
		near: number;
		far: number;
		position: [number, number, number];
	};
	controls: {
		target: [number, number, number];
		dampingFactor: number;
		minDistance: number;
		maxDistance: number;
		minPolarAngle: number;
		maxPolarAngle: number;
		minAzimuthAngle: number;
		maxAzimuthAngle: number;
	};
}
