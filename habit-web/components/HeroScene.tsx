"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MeshDistortMaterial, Sphere, Torus } from "@react-three/drei";
import * as THREE from "three";

function Particles() {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const count = 400;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 2.4 + Math.random() * 2.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = radius * Math.cos(phi);
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.04;
    pointsRef.current.rotation.x = state.clock.getElapsedTime() * 0.015;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#FF7A45" transparent opacity={0.6} sizeAttenuation />
    </points>
  );
}

function OrbitRing({
  radius,
  tilt,
  speed,
  color,
  opacity,
}: {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  color: string;
  opacity: number;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ringRef.current) return;
    ringRef.current.rotation.z = state.clock.getElapsedTime() * speed;
  });

  return (
    <group rotation={tilt}>
      <Torus ref={ringRef} args={[radius, 0.008, 16, 100]}>
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </Torus>
    </group>
  );
}

function CoreOrb() {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.22;
      meshRef.current.rotation.x = Math.sin(t * 0.3) * 0.15;
      meshRef.current.position.y = Math.sin(t * 0.8) * 0.12;
    }
    if (glowRef.current) {
      glowRef.current.rotation.y = -t * 0.1;
      const pulse = 1 + Math.sin(t * 1.2) * 0.04;
      glowRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      {/* outer soft glow shell */}
      <Sphere ref={glowRef} args={[1.75, 32, 32]}>
        <meshBasicMaterial color="#FF7A45" transparent opacity={0.06} />
      </Sphere>

      {/* main distorted core */}
      <Sphere ref={meshRef} args={[1.3, 96, 96]}>
        <MeshDistortMaterial
          color="#FF7A45"
          emissive="#FF7A45"
          emissiveIntensity={0.6}
          distort={0.45}
          speed={1.4}
          roughness={0.1}
          metalness={0.15}
        />
      </Sphere>
    </group>
  );
}

export default function HeroScene() {
  return (
    <div className="w-full h-full">
      <Canvas camera={{ position: [0, 0, 6.5], fov: 48 }}>
        <ambientLight intensity={0.45} />
        <pointLight position={[3, 3, 4]} intensity={2} color="#FF7A45" />
        <pointLight position={[-4, -2, 2]} intensity={0.7} color="#7FB88A" />
        <pointLight position={[0, 4, -3]} intensity={0.4} color="#FFFFFF" />

        <CoreOrb />
        <OrbitRing radius={2.1} tilt={[1.4, 0.3, 0]} speed={0.15} color="#FF7A45" opacity={0.25} />
        <OrbitRing radius={2.6} tilt={[1.0, -0.4, 0.3]} speed={-0.1} color="#7FB88A" opacity={0.15} />
        <Particles />
      </Canvas>
    </div>
  );
}