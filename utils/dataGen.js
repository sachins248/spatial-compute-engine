export function generateMassiveDataset(count = 10000) {
    const data = new Float32Array(count * 4); // x, y, z, scale
    const colors = new Float32Array(count * 3); // r, g, b

    for (let i = 0; i < count; i++) {
        // 1. Position: Sphere distribution
        const r = 50 * Math.cbrt(Math.random());
        const theta = Math.random() * 2 * Math.PI;
        const phi = Math.acos(2 * Math.random() - 1);

        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta);
        const z = r * Math.cos(phi);

        // 2. Color: Semantic Clusters (Red=Action, Blue=SciFi, etc)
        const cluster = Math.floor(Math.random() * 5);
        let color = [1, 1, 1];

        if (cluster === 0) color = [1, 0.2, 0.2]; // Action (Red)
        if (cluster === 1) color = [0.2, 0.2, 1]; // SciFi (Blue)
        if (cluster === 2) color = [0.2, 1, 0.2]; // Adventure (Green)
        if (cluster === 3) color = [1, 1, 0.2]; // Comedy (Yellow)
        if (cluster === 4) color = [0.8, 0.2, 1]; // Drama (Purple)

        // Add noise to position and color
        const stride4 = i * 4;
        const stride3 = i * 3;

        data[stride4] = x;
        data[stride4 + 1] = y;
        data[stride4 + 2] = z;
        data[stride4 + 3] = Math.random() * 0.5 + 0.5; // Random scale

        colors[stride3] = color[0] + (Math.random() - 0.5) * 0.2;
        colors[stride3 + 1] = color[1] + (Math.random() - 0.5) * 0.2;
        colors[stride3 + 2] = color[2] + (Math.random() - 0.5) * 0.2;
    }

    return { positions: data, colors: colors };
}
