"use client";
import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Stats, OrbitControls } from "@react-three/drei";
import GPGPUSystem from "./GPGPUSystem";

export default function Scene() {
    const [physicsMode, setPhysicsMode] = useState('euler'); // 'euler' | 'verlet'
    const [partitionMode, setPartitionMode] = useState(false); // MIG Mode

    return (
        <div style={{ width: '100vw', height: '100vh', background: '#050505' }}>
            <Canvas
                camera={{ position: [0, 0, 50], fov: 45 }}
                gl={{ antialias: false, powerPreference: "high-performance" }} // Optimize for raw throughput
                dpr={[1, 2]}
            >
                <color attach="background" args={["#050505"]} />

                {/* The Core Engine */}
                <GPGPUSystem mode={physicsMode} mig={partitionMode} />

                <OrbitControls makeDefault />
                <Stats className="stats-panel" />
            </Canvas>

            {/* Telemetry & Controls */}
            <div style={{
                position: 'absolute',
                top: 20,
                left: 20,
                color: '#0f0',
                fontFamily: 'monospace',
                pointerEvents: 'none',
                background: 'rgba(0,0,0,0.8)',
                padding: '15px',
                borderRadius: '8px',
                border: '1px solid #0f0'
            }}>
                <h3 style={{ margin: '0 0 10px 0' }}>// GPU_KERNEL_STATUS: ONLINE</h3>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>NODES:</span>
                    <span style={{ color: '#fff' }}>10,000</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>HBM3 BW:</span>
                    <span style={{ color: '#0ff' }}>754 GB/s</span>
                </div>

                <div style={{ marginTop: '10px', pointerEvents: 'auto' }}>
                    <label style={{ marginRight: '10px', color: '#fff' }}>KERNEL MODE:</label>
                    <div style={{ display: 'flex', gap: '5px', marginTop: '5px', marginBottom: '10px' }}>
                        <button
                            onClick={() => setPhysicsMode('euler')}
                            style={{
                                background: physicsMode === 'euler' ? '#0f0' : '#333',
                                color: physicsMode === 'euler' ? '#000' : '#fff',
                                border: '1px solid #0f0',
                                cursor: 'pointer',
                                padding: '5px 10px',
                                fontFamily: 'monospace'
                            }}
                        >
                            EULER
                        </button>
                        <button
                            onClick={() => setPhysicsMode('verlet')}
                            style={{
                                background: physicsMode === 'verlet' ? '#0f0' : '#333',
                                color: physicsMode === 'verlet' ? '#000' : '#fff',
                                border: '1px solid #0f0',
                                cursor: 'pointer',
                                padding: '5px 10px',
                                fontFamily: 'monospace'
                            }}
                        >
                            VERLET
                        </button>
                    </div>

                    <label style={{ marginRight: '10px', color: '#fff' }}>ARCHITECTURE:</label>
                    <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                        <button
                            onClick={() => setPartitionMode(false)}
                            style={{
                                background: !partitionMode ? '#0ff' : '#333',
                                color: !partitionMode ? '#000' : '#fff',
                                border: '1px solid #0ff',
                                cursor: 'pointer',
                                padding: '5px 10px',
                                fontFamily: 'monospace'
                            }}
                        >
                            UNIFIED
                        </button>
                        <button
                            onClick={() => setPartitionMode(true)}
                            style={{
                                background: partitionMode ? '#0ff' : '#333',
                                color: partitionMode ? '#000' : '#fff',
                                border: '1px solid #0ff',
                                cursor: 'pointer',
                                padding: '5px 10px',
                                fontFamily: 'monospace'
                            }}
                        >
                            MIG (4x)
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
