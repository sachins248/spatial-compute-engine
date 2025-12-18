import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { generateMassiveDataset } from "../utils/dataGen";

const COUNT = 10000;

export default function GPGPUSystem({ mode = 'euler', mig = false }) {
    const meshRef = useRef();

    // 1. Generate Data
    const { positions, colors } = useMemo(() => generateMassiveDataset(COUNT), []);

    // 2. Initial Upload
    useEffect(() => {
        if (!meshRef.current) return;
        const dummy = new THREE.Object3D();
        for (let i = 0; i < COUNT; i++) {
            const i4 = i * 4;
            dummy.position.set(positions[i4], positions[i4 + 1], positions[i4 + 2]);
            dummy.scale.setScalar(positions[i4 + 3]);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
            meshRef.current.setColorAt(i, new THREE.Color(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]));
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
        meshRef.current.instanceColor.needsUpdate = true;
    }, []);

    // 3. Physics Buffers
    const velocities = useMemo(() => new Float32Array(COUNT * 3), []);
    // Verlet needs Previous Positions
    const prevPositions = useMemo(() => {
        const arr = new Float32Array(COUNT * 3);
        // Initialize prev = current
        for (let i = 0; i < COUNT * 3; i++) arr[i] = positions[Math.floor(i / 3) * 4 + (i % 3)];
        return arr;
    }, [positions]);

    const dummy = useMemo(() => new THREE.Object3D(), []);

    // 4. Compute Kernel
    useFrame((state, delta) => {
        if (!meshRef.current) return;
        const time = state.clock.elapsedTime;
        const dt = Math.min(delta, 0.1); // Cap delta for stability

        const cycle = (time % 10) / 10;
        const focusRed = cycle > 0.5;

        for (let i = 0; i < COUNT; i++) {
            const i3 = i * 3;
            const i4 = i * 4;

            let x = positions[i4];
            let y = positions[i4 + 1];
            let z = positions[i4 + 2];

            // Calculate Force
            const dist = Math.sqrt(x * x + y * y + z * z);
            let fx = 0, fy = 0, fz = 0;

            // Interaction Logic
            // DYNAMIC CONSTANTS based on Mode
            const isEuler = mode === 'euler';
            // User Feedback: Euler needs to be FASTER. Verlet is snappy.
            // Tuning: Euler = 50.0 (Super Fast), Verlet = 5.0 (Smooth)
            const springStrength = isEuler ? 50.0 : 5.0;
            const repelStrength = isEuler ? 10.0 : 2.0;

            const r = colors[i3];
            const isRed = r > 0.8;

            // MIG PARTITIONING LOGIC
            let offsetX = 0;
            let offsetY = 0;

            // If MIG is ON, we split the 10,000 nodes into 4 virtual quadrants
            // 0-2500: Top Left, 2500-5000: Top Right, etc.
            if (mig) {
                const quadrant = Math.floor(i / (COUNT / 4));
                // 0: (-20, 20), 1: (20, 20), 2: (-20, -20), 3: (20, -20)
                if (quadrant === 0) { offsetX = -30; offsetY = 20; }
                if (quadrant === 1) { offsetX = 30; offsetY = 20; }
                if (quadrant === 2) { offsetX = -30; offsetY = -20; }
                if (quadrant === 3) { offsetX = 30; offsetY = -20; }

                // Color override for visualization (Optional, but cool for MIG)
                // meshRef.current.setColorAt(i, ...) -> We can't easily do this per-frame efficiently without buffer overhead
                // So we stick to spatial separation.
            }

            // Interaction Logic
            if (focusRed && isRed) {
                // Grid Layout
                const row = Math.floor(i / 50) % 50;
                const col = i % 50;

                // If MIG, snap to Quadrant Center
                const targetX = ((col - 25) * 0.5) + offsetX;
                const targetY = ((row - 25) * 0.5) + offsetY;
                const targetZ = 30;

                fx += (targetX - x) * springStrength;
                fy += (targetY - y) * springStrength;
                fz += (targetZ - z) * springStrength;
            } else if (focusRed) {
                // Repel
                // If MIG, repel from Quadrant Center
                const localX = x - offsetX;
                const localY = y - offsetY;
                const localDist = Math.sqrt(localX * localX + localY * localY + z * z);

                const gravity = -repelStrength * (localDist - 20); // Smaller repel radius in MIG
                const invDist = localDist > 0 ? 1 / localDist : 1;

                fx += (localX * invDist) * gravity;
                fy += (localY * invDist) * gravity;
                fz += (z * invDist) * gravity;
            } else {
                // Galaxy Swirl
                // If MIG, swirl around Quadrant Center
                const localX = x - offsetX;
                const localY = y - offsetY;
                const localDist = Math.sqrt(localX * localX + localY * localY + z * z);

                const gravity = -0.2 * (localDist - 10);
                const invDist = localDist > 0 ? 1 / localDist : 1;
                const noiseX = Math.sin(y * 0.1 + time) * 0.5;
                const noiseY = Math.cos(z * 0.1 + time) * 0.5;
                const noiseZ = Math.sin(x * 0.1 + time) * 0.5;

                fx += (localX * invDist) * gravity + noiseX;
                fy += (localY * invDist) * gravity + noiseY;
                fz += (z * invDist) * gravity + noiseZ;
            }

            // INTEGRATION SOLVER
            if (isEuler) {
                // EULER: Lower Damping (0.98) to let velocity build up fast
                velocities[i3] = (velocities[i3] + fx * dt) * 0.98;
                velocities[i3 + 1] = (velocities[i3 + 1] + fy * dt) * 0.98;
                velocities[i3 + 2] = (velocities[i3 + 2] + fz * dt) * 0.98;

                positions[i4] += velocities[i3] * dt;
                positions[i4 + 1] += velocities[i3 + 1] * dt;
                positions[i4 + 2] += velocities[i3 + 2] * dt;

            } else {
                // VERLET: Standard Damping
                const damping = 0.98;

                const oldX = prevPositions[i3];
                const oldY = prevPositions[i3 + 1];
                const oldZ = prevPositions[i3 + 2];

                const nextX = x + (x - oldX) * damping + fx * dt * dt;
                const nextY = y + (y - oldY) * damping + fy * dt * dt;
                const nextZ = z + (z - oldZ) * damping + fz * dt * dt;

                // Update History
                prevPositions[i3] = x;
                prevPositions[i3 + 1] = y;
                prevPositions[i3 + 2] = z;

                // Update Position
                positions[i4] = nextX;
                positions[i4 + 1] = nextY;
                positions[i4 + 2] = nextZ;
            }

            // Update Visuals
            dummy.position.set(positions[i4], positions[i4 + 1], positions[i4 + 2]);
            const scale = (focusRed && isRed) ? 1.0 : (focusRed ? 0.1 : positions[i4 + 3]);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        // OPTIMIZATION: frustumCulled={false}
        // Since the galaxy surrounds the camera, checking bounds every frame is wasted CPU usage.
        // We always want to draw it.
        <instancedMesh ref={meshRef} args={[null, null, COUNT]} frustumCulled={false}>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
    );
}
