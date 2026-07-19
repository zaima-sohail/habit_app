"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sphere, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";

function Flame({ streak }: { streak: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Intensity grows with streak, capped so it doesn't get absurd at high streaks
  const intensity = Math.min(1, streak / 30);
  const scale = 0.8 + intensity * 0.6;
  const color = new THREE.Color().lerpColors(
    new THREE.Color("#4A2F22"), // dim ember at streak 0
    new THREE.Color("#FF7A45"), // bright ember at high streak
    intensity
  );

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    meshRef.current.rotation.y = t * 0.3;
    meshRef.current.position.y = Math.sin(t * 1.5) * 0.08;
  });

  return (
    <Sphere ref={meshRef} args={[1, 64, 64]} scale={scale}>
      <MeshDistortMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.4 + intensity * 0.6}
        distort={0.35 + intensity * 0.2}
        speed={1.5}
        roughness={0.2}
      />
    </Sphere>
  );
}

export default function StreakFlame3D({ streak }: { streak: number }) {
  return (
    <div className="w-full h-48">
      <Canvas camera={{ position: [0, 0, 3.2], fov: 45 }}>
        <ambientLight intensity={0.4} />
        <pointLight position={[2, 2, 2]} intensity={1.2} color="#FF7A45" />
        <pointLight position={[-2, -1, 1]} intensity={0.5} color="#7FB88A" />
        <Flame streak={streak} />
      </Canvas>
    </div>
  );
}