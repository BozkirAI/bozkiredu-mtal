import { useEffect, useRef } from "react";
import * as THREE from "three";

export type ActiveHighGraphicsMode = "hg-dark" | "hg-light";

interface HighGraphicsStageProps {
  mode: ActiveHighGraphicsMode;
  animationsEnabled: boolean;
}

export function HighGraphicsStage({
  mode,
  animationsEnabled,
}: HighGraphicsStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const allowLoop = animationsEnabled && !prefersReduced;

    const isDark = mode === "hg-dark";
    const bgHex = isDark ? 0x050506 : 0xf6f6f4;
    const primaryLineHex = isDark ? 0xffffff : 0x18181b;
    const prismFillHex = isDark ? 0x101014 : 0xe4e4e0;
    const particleHex = isDark ? 0xd4d4d8 : 0x3f3f46;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.15 : 1.0;
    renderer.setClearColor(bgHex, 1);

    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(bgHex, isDark ? 0.042 : 0.036);

    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      120
    );
    camera.position.set(0, 1.4, 15);

    // Subtle monochrome studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, isDark ? 0.55 : 0.9);
    scene.add(ambient);

    const rimLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.45 : 0.7);
    rimLight.position.set(8, 12, 10);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(
      isDark ? 0xa1a1aa : 0x71717a,
      isDark ? 0.6 : 0.4
    );
    fillLight.position.set(-10, -6, 6);
    scene.add(fillLight);

    // 1. Instanced architectural monolith field (single draw call)
    const prismCount = 26;
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const boxMat = new THREE.MeshStandardMaterial({
      color: prismFillHex,
      roughness: isDark ? 0.35 : 0.6,
      metalness: isDark ? 0.55 : 0.15,
      transparent: true,
      opacity: isDark ? 0.68 : 0.42,
    });
    const instancedPrisms = new THREE.InstancedMesh(boxGeo, boxMat, prismCount);

    const dummy = new THREE.Object3D();
    const prismSeeds: {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      speed: number;
      phase: number;
    }[] = [];

    for (let i = 0; i < prismCount; i += 1) {
      const angle = (i / prismCount) * Math.PI * 2;
      const radius = 8.5 + (i % 4) * 3.1;
      const x = Math.cos(angle) * radius * 1.35;
      const y = ((i % 5) - 2) * 2.4;
      const z = -6 - (i % 6) * 2.6;
      const sx = 0.45 + (i % 3) * 0.35;
      const sy = 1.6 + (i % 4) * 1.1;
      const sz = 0.45 + ((i + 1) % 3) * 0.3;

      prismSeeds.push({
        x,
        y,
        z,
        sx,
        sy,
        sz,
        speed: 0.12 + (i % 5) * 0.04,
        phase: i * 0.73,
      });

      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0.15 * (i % 3), angle * 0.4, 0.08);
      dummy.updateMatrix();
      instancedPrisms.setMatrixAt(i, dummy.matrix);
    }
    instancedPrisms.instanceMatrix.needsUpdate = true;
    scene.add(instancedPrisms);

    // 2. Central architectural wireframe sculpture (octahedral orbital rings)
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(4.8, 0.4, -3.5);

    const coreGeo = new THREE.IcosahedronGeometry(3.2, 1);
    const coreEdgesGeo = new THREE.EdgesGeometry(coreGeo);
    const coreLineMat = new THREE.LineBasicMaterial({
      color: primaryLineHex,
      transparent: true,
      opacity: isDark ? 0.22 : 0.16,
    });
    const coreWire = new THREE.LineSegments(coreEdgesGeo, coreLineMat);
    sculptureGroup.add(coreWire);

    const ringGeo = new THREE.TorusGeometry(4.9, 0.015, 8, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: primaryLineHex,
      transparent: true,
      opacity: isDark ? 0.18 : 0.13,
    });
    const ringA = new THREE.Mesh(ringGeo, ringMat);
    ringA.rotation.x = Math.PI * 0.36;
    ringA.rotation.y = Math.PI * 0.14;
    sculptureGroup.add(ringA);

    const ringB = new THREE.Mesh(ringGeo, ringMat);
    ringB.scale.setScalar(1.22);
    ringB.rotation.x = -Math.PI * 0.28;
    ringB.rotation.z = Math.PI * 0.22;
    sculptureGroup.add(ringB);

    scene.add(sculptureGroup);

    // 3. Architectural floor perspective grid
    const gridHelper = new THREE.GridHelper(
      56,
      28,
      primaryLineHex,
      primaryLineHex
    );
    gridHelper.position.set(0, -6.2, -10);
    const gridMaterials = Array.isArray(gridHelper.material)
      ? gridHelper.material
      : [gridHelper.material];
    gridMaterials.forEach((m) => {
      m.transparent = true;
      m.opacity = isDark ? 0.1 : 0.08;
    });
    scene.add(gridHelper);

    // 4. Sparse monochrome depth particles (single Points draw call)
    const particleCount = 140;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = ((i * 73) % 44) - 22;
      positions[i * 3 + 1] = ((i * 41) % 24) - 12;
      positions[i * 3 + 2] = -((i * 29) % 26) - 2;
    }
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pointsMat = new THREE.PointsMaterial({
      color: particleHex,
      size: isDark ? 0.09 : 0.075,
      transparent: true,
      opacity: isDark ? 0.42 : 0.32,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(pointsGeo, pointsMat);
    scene.add(points);

    // Pointer + Scroll targets
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let scrollTarget = 0;
    let scrollSmooth = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointer.tx = Math.max(-1, Math.min(1, nx));
      pointer.ty = Math.max(-1, Math.min(1, ny));
    };

    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      if (!allowLoop) {
        renderer.render(scene, camera);
      }
    };

    let contextLost = false;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      canvas.style.opacity = "0";
    };
    const onContextRestored = () => {
      contextLost = false;
      canvas.style.opacity = "1";
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    window.addEventListener("resize", onResize, { passive: true });
    if (allowLoop) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    onScroll();

    const clock = new THREE.Clock();
    let rafId = 0;
    let pausedByVisibility = document.hidden;

    const renderFrame = (elapsed: number) => {
      if (contextLost) return;

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      scrollSmooth += (scrollTarget - scrollSmooth) * 0.06;

      camera.position.x = pointer.x * 1.15;
      camera.position.y = 1.4 - pointer.y * 0.65 - scrollSmooth * 2.4;
      camera.position.z = 15 - scrollSmooth * 2.2;
      camera.lookAt(0, -scrollSmooth * 1.2, -5);

      sculptureGroup.rotation.y = elapsed * 0.09 + scrollSmooth * 1.4;
      sculptureGroup.rotation.x = Math.sin(elapsed * 0.14) * 0.18;
      ringA.rotation.z = elapsed * 0.07;
      ringB.rotation.y = -elapsed * 0.05;

      for (let i = 0; i < prismCount; i += 1) {
        const s = prismSeeds[i];
        const bob = Math.sin(elapsed * s.speed + s.phase) * 0.35;
        dummy.position.set(s.x, s.y + bob, s.z);
        dummy.scale.set(s.sx, s.sy, s.sz);
        dummy.rotation.set(
          0.12 + elapsed * s.speed * 0.25,
          s.phase + elapsed * s.speed * 0.35,
          0.08
        );
        dummy.updateMatrix();
        instancedPrisms.setMatrixAt(i, dummy.matrix);
      }
      instancedPrisms.instanceMatrix.needsUpdate = true;

      points.rotation.y = elapsed * 0.015;
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (pausedByVisibility) return;
      rafId = window.requestAnimationFrame(tick);
      renderFrame(clock.getElapsedTime());
    };

    const onVisibility = () => {
      pausedByVisibility = document.hidden;
      if (!pausedByVisibility && allowLoop) {
        clock.getDelta();
        rafId = window.requestAnimationFrame(tick);
      } else if (pausedByVisibility && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    if (allowLoop) {
      document.addEventListener("visibilitychange", onVisibility);
      rafId = window.requestAnimationFrame(tick);
    } else {
      renderFrame(0.6);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);

      boxGeo.dispose();
      boxMat.dispose();
      coreGeo.dispose();
      coreEdgesGeo.dispose();
      coreLineMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      gridHelper.geometry.dispose();
      gridMaterials.forEach((m) => m.dispose());
      pointsGeo.dispose();
      pointsMat.dispose();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [mode, animationsEnabled]);

  return <div ref={containerRef} className="hg-stage-canvas no-print" />;
}
