"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/*
  Reflections of a moving scene, refreshed a dozen times a second instead
  of on every frame.

  Each refresh draws the surroundings six times and then filters the result
  into its blurred levels: more work than the rest of the hero put together.
  What it shows is a slow gradient drifting inside a soft reflection, so a
  few frames' delay can't be seen.
*/
export default function LiveEnvironment({ resolution, live, children }: { resolution: number; live: boolean; children: ReactNode }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const around = useMemo(() => new THREE.Scene(), []);
  const { target, camera } = useMemo(() => {
    const target = new THREE.WebGLCubeRenderTarget(resolution, { type: THREE.HalfFloatType });
    return { target, camera: new THREE.CubeCamera(0.1, 1000, target) };
  }, [resolution]);
  const state = useMemo(() => ({ frame: 0 }), []);

  useEffect(() => {
    const before = scene.environment;
    scene.environment = target.texture;
    return () => {
      scene.environment = before;
      target.dispose();
    };
  }, [scene, target]);

  useFrame(() => {
    const n = state.frame++;
    /* the first few frames settle it, then one in five */
    if (n > 3 && (!live || n % 5)) return;
    const auto = gl.autoClear;
    gl.autoClear = true;
    camera.update(gl, around);
    gl.autoClear = auto;
  });

  return createPortal(children, around);
}
