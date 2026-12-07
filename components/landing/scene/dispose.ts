import * as THREE from "three";

function disposeTexture(value: unknown): void {
  if (!value || typeof value !== "object") return;
  const candidate = value as {
    isTexture?: boolean;
    dispose?: () => void;
    source?: { data?: { close?: () => void } };
  };
  if (candidate.isTexture) {
    candidate.dispose?.();
    candidate.source?.data?.close?.();
  }
}

/**
 * Recursively disposes geometries, materials, and GPU textures under a Three.js Object3D.
 */
export function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const meshLike = obj as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    if (meshLike.geometry) {
      meshLike.geometry.dispose();
    }

    if (meshLike.material) {
      const materials = Array.isArray(meshLike.material)
        ? meshLike.material
        : [meshLike.material];

      for (const material of materials) {
        for (const propValue of Object.values(material)) {
          disposeTexture(propValue);
        }
        material.dispose();
      }
    }
  });
}
