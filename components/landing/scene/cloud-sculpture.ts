import * as THREE from "three";
import { ARTIFACT_POSITIONS, type SceneBudget } from "./scene-config";

export interface CloudSculptureHandle {
  group: THREE.Group;
  update: (elapsedSec: number, scrollProgress: number, reducedMotion: boolean) => void;
}

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  attribute float aScale;
  attribute float aPhase;
  varying float vAlpha;
  varying float vTint;

  void main() {
    vec3 pos = position;
    float orbit = uTime * 0.14 + aPhase;
    pos.y += sin(orbit + pos.x * 0.45) * 0.22;
    pos.x += cos(orbit * 0.7) * 0.08;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aScale * uPixelRatio * (52.0 / max(1.0, -mvPosition.z));

    float depthFade = smoothstep(16.0, 3.0, -mvPosition.z);
    vAlpha = depthFade * 0.72;
    vTint = clamp(uScroll * 0.8 + sin(aPhase) * 0.2 + 0.2, 0.0, 1.0);
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vTint;

  void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;
    float soft = pow(1.0 - dist * 2.0, 2.2);
    vec3 cyan = vec3(0.22, 0.74, 0.97);
    vec3 emerald = vec3(0.20, 0.83, 0.60);
    vec3 color = mix(cyan, emerald, vTint);
    gl_FragColor = vec4(color, soft * vAlpha);
  }
`;

export function createCloudSculpture(budget: SceneBudget): CloudSculptureHandle {
  const group = new THREE.Group();

  // Reusable hoisted objects (zero per-frame allocations)
  const dummy = new THREE.Object3D();
  const emeraldColor = new THREE.Color("#10b981");
  const cyanColor = new THREE.Color("#38bdf8");
  const amberColor = new THREE.Color("#f59e0b");
  const coralColor = new THREE.Color("#fb7185");
  const graphiteColor = new THREE.Color("#1e2636");
  const tempColor = new THREE.Color();

  // 1. Orbital Cloud Monolith Ring (InstancedMesh — single draw call)
  const monolithGeo = new THREE.BoxGeometry(0.16, 0.68, 0.34);
  const monolithMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.28,
    metalness: 0.76,
  });
  const monolithMesh = new THREE.InstancedMesh(
    monolithGeo,
    monolithMat,
    budget.monolithCount
  );
  monolithMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const phases = new Float32Array(budget.monolithCount);
  const radii = new Float32Array(budget.monolithCount);
  const baseHeights = new Float32Array(budget.monolithCount);
  const baseScales = new Float32Array(budget.monolithCount);

  for (let i = 0; i < budget.monolithCount; i++) {
    const ratio = i / budget.monolithCount;
    const angle = ratio * Math.PI * 2;
    const band = i % 3;
    const radius = 2.6 + band * 0.78 + Math.sin(angle * 3) * 0.24;
    const y = Math.sin(angle * 2 + band) * 0.52;

    phases[i] = angle;
    radii[i] = radius;
    baseHeights[i] = y;
    baseScales[i] = 0.65 + (i % 5) * 0.18;

    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.set(0, -angle + Math.PI * 0.5, (band - 1) * 0.14);
    dummy.scale.set(1, baseScales[i], 1);
    dummy.updateMatrix();
    monolithMesh.setMatrixAt(i, dummy.matrix);

    if (i % 19 === 0) {
      monolithMesh.setColorAt(i, coralColor);
    } else if (i % 13 === 0) {
      monolithMesh.setColorAt(i, amberColor);
    } else if (i % 11 === 0) {
      monolithMesh.setColorAt(i, cyanColor);
    } else {
      monolithMesh.setColorAt(i, graphiteColor);
    }
  }
  monolithMesh.instanceMatrix.needsUpdate = true;
  if (monolithMesh.instanceColor) monolithMesh.instanceColor.needsUpdate = true;
  group.add(monolithMesh);

  // 2. Central Telemetry Core (Obsidian Prism + Geodesic Wireframe)
  const coreGroup = new THREE.Group();
  const coreInnerGeo = new THREE.IcosahedronGeometry(0.95, 1);
  const coreInnerMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    emissive: "#064e3b",
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.85,
    flatShading: true,
  });
  const coreInner = new THREE.Mesh(coreInnerGeo, coreInnerMat);
  coreGroup.add(coreInner);

  const coreCageGeo = new THREE.IcosahedronGeometry(1.38, 1);
  const coreCageMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    wireframe: true,
    transparent: true,
    opacity: 0.24,
  });
  const coreCage = new THREE.Mesh(coreCageGeo, coreCageMat);
  coreGroup.add(coreCage);
  group.add(coreGroup);

  // 3. Artifact A: Unattached Disk Vault (Amber #fbbf24)
  const diskGroup = new THREE.Group();
  diskGroup.position.set(...ARTIFACT_POSITIONS.disk);

  const platterGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.12, 32);
  const platterMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    emissive: "#b45309",
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.82,
  });
  for (let layer = -1; layer <= 1; layer++) {
    const platter = new THREE.Mesh(platterGeo, platterMat);
    platter.position.y = layer * 0.23;
    diskGroup.add(platter);
  }

  const diskRingGeo = new THREE.TorusGeometry(0.84, 0.025, 12, 48);
  const diskRingMat = new THREE.MeshStandardMaterial({
    color: "#fbbf24",
    emissive: "#f59e0b",
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.5,
  });
  const diskRing = new THREE.Mesh(diskRingGeo, diskRingMat);
  diskRing.rotation.x = Math.PI * 0.42;
  diskGroup.add(diskRing);
  group.add(diskGroup);

  // 4. Artifact B: Idle Public IP Beacon (Cyan #38bdf8)
  const ipGroup = new THREE.Group();
  ipGroup.position.set(...ARTIFACT_POSITIONS.ip);

  const ipCoreGeo = new THREE.OctahedronGeometry(0.32, 0);
  const ipCoreMat = new THREE.MeshStandardMaterial({
    color: "#bae6fd",
    emissive: "#38bdf8",
    emissiveIntensity: 1.0,
    roughness: 0.15,
    metalness: 0.4,
  });
  const ipCore = new THREE.Mesh(ipCoreGeo, ipCoreMat);
  ipGroup.add(ipCore);

  const ipRingGeo = new THREE.TorusGeometry(0.72, 0.02, 12, 48);
  const ipRingMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#0284c7",
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.65,
  });
  const ipRingOuter = new THREE.Mesh(ipRingGeo, ipRingMat);
  ipRingOuter.rotation.set(Math.PI * 0.35, 0.2, 0);
  const ipRingInner = new THREE.Mesh(ipRingGeo, ipRingMat);
  ipRingInner.scale.setScalar(0.72);
  ipRingInner.rotation.set(-Math.PI * 0.3, 0.5, 0.4);
  ipGroup.add(ipRingOuter, ipRingInner);
  group.add(ipGroup);

  // 5. Artifact C: Oversized VM Monolith (Large shell + tiny <20% coral core)
  const vmGroup = new THREE.Group();
  vmGroup.position.set(...ARTIFACT_POSITIONS.vm);

  const vmShellGeo = new THREE.BoxGeometry(1.38, 1.38, 1.38);
  const vmShellMat = new THREE.MeshBasicMaterial({
    color: "#fb7185",
    wireframe: true,
    transparent: true,
    opacity: 0.34,
  });
  const vmShell = new THREE.Mesh(vmShellGeo, vmShellMat);

  const vmInnerGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);
  const vmInnerMat = new THREE.MeshStandardMaterial({
    color: "#fecdd3",
    emissive: "#f43f5e",
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.45,
  });
  const vmInner = new THREE.Mesh(vmInnerGeo, vmInnerMat);
  vmGroup.add(vmShell, vmInner);
  group.add(vmGroup);

  // 6. Floor Telemetry Radar Rings (Static ground plane contours)
  const contourGroup = new THREE.Group();
  contourGroup.position.y = -1.55;
  const contourMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
  });
  for (const radius of [2.1, 3.3, 4.6]) {
    const ringGeo = new THREE.RingGeometry(radius - 0.012, radius + 0.012, 72);
    const ring = new THREE.Mesh(ringGeo, contourMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.matrixAutoUpdate = false;
    ring.updateMatrix();
    contourGroup.add(ring);
  }
  group.add(contourGroup);

  // 7. Custom GLSL Atmospheric Particle Field
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(budget.particleCount * 3);
  const scales = new Float32Array(budget.particleCount);
  const pPhases = new Float32Array(budget.particleCount);

  for (let i = 0; i < budget.particleCount; i++) {
    const theta = (i / budget.particleCount) * Math.PI * 2 * 5.0;
    const rad = 1.6 + ((i * 37) % 100) * 0.055;
    positions[i * 3] = Math.cos(theta) * rad;
    positions[i * 3 + 1] = (((i * 53) % 100) / 100 - 0.5) * 4.2;
    positions[i * 3 + 2] = Math.sin(theta) * rad;
    scales[i] = 0.6 + ((i * 19) % 10) * 0.14;
    pPhases[i] = (i * 0.73) % (Math.PI * 2);
  }

  particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(pPhases, 1));

  const particleUniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, budget.maxDpr) },
  };

  const particleMat = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    uniforms: particleUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  group.add(particles);

  function update(
    elapsedSec: number,
    scrollProgress: number,
    reducedMotion: boolean
  ): void {
    const t = reducedMotion ? 0 : elapsedSec;
    particleUniforms.uTime.value = t;
    particleUniforms.uScroll.value = scrollProgress;

    // Central core transitions toward emerald optimized glow as scroll progresses
    coreInnerMat.emissiveIntensity = 0.35 + scrollProgress * 0.75;
    tempColor.copy(cyanColor).lerp(emeraldColor, scrollProgress);
    coreCageMat.color.copy(tempColor);

    if (!reducedMotion) {
      monolithMesh.rotation.y = t * 0.045 + scrollProgress * 0.65;
      coreGroup.rotation.y = -t * 0.12;
      coreGroup.rotation.x = Math.sin(t * 0.25) * 0.08;

      diskGroup.rotation.y = t * 0.32;
      diskRing.rotation.z = t * 0.4;

      ipCore.rotation.y = t * 0.6;
      ipRingOuter.rotation.z = t * 0.48;
      ipRingInner.rotation.y = -t * 0.55;
      const ipPulse = 1 + Math.sin(t * 2.2) * 0.08;
      ipCore.scale.setScalar(ipPulse);

      vmGroup.rotation.y = t * 0.18;
      vmGroup.rotation.x = Math.sin(t * 0.35) * 0.06;
      const vmPulse = 1 + Math.sin(t * 2.6) * 0.1;
      vmInner.scale.setScalar(vmPulse);

      // Gentle vertical breath on selected orbital monoliths
      for (let i = 0; i < budget.monolithCount; i += 4) {
        const angle = phases[i];
        const radius = radii[i];
        const y = baseHeights[i] + Math.sin(t * 1.1 + angle * 2) * 0.07;
        dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        dummy.rotation.set(0, -angle + Math.PI * 0.5, ((i % 3) - 1) * 0.14);
        dummy.scale.set(1, baseScales[i], 1);
        dummy.updateMatrix();
        monolithMesh.setMatrixAt(i, dummy.matrix);
      }
      monolithMesh.instanceMatrix.needsUpdate = true;
    }
  }

  return { group, update };
}
