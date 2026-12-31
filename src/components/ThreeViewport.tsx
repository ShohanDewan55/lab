import { RotateCcw, SunMedium } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ColormapName, SimulationPayload } from '../types/lab';

interface ThreeViewportProps {
  payload: SimulationPayload;
  colormap: ColormapName;
  wireframe: boolean;
  heightPx?: number;
}

function sampleColormap(t: number, cmap: ColormapName): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  if (cmap === 'coolwarm') {
    if (c < 0.5) {
      const u = c * 2;
      return [(30 + u * 190) / 255, (120 + u * 110) / 255, (235 - u * 10) / 255];
    }
    const u = (c - 0.5) * 2;
    return [(220 + u * 29) / 255, (230 - u * 135) / 255, (225 - u * 175) / 255];
  }
  if (cmap === 'plasma') {
    return [
      Math.min(1, 0.05 + 0.95 * Math.pow(c, 0.75)),
      Math.min(1, Math.max(0, 0.9 * Math.pow(c, 2.0))),
      Math.min(1, Math.max(0, 0.55 + 0.4 * Math.sin(c * Math.PI) - 0.65 * c)),
    ];
  }
  // Viridis
  return [
    Math.min(1, Math.max(0, (68 + 185 * Math.pow(c, 1.45)) / 255)),
    Math.min(1, Math.max(0, (24 + 205 * Math.sin(c * Math.PI * 0.72)) / 255)),
    Math.min(1, Math.max(0, (135 + 95 * Math.sin(c * Math.PI) - 70 * c) / 255)),
  ];
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

function createCylinderBetween(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  material: THREE.Material,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = Math.max(0.01, dir.length());
  const geom = new THREE.CylinderGeometry(radius, radius, len, 12);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function ThreeViewport({
  payload,
  colormap,
  wireframe,
  heightPx = 500,
}: ThreeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [lightIntensity, setLightIntensity] = useState(1.1);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    contentGroup: THREE.Group;
    keyLight: THREE.DirectionalLight;
    ambientLight: THREE.AmbientLight;
    pickables: THREE.Object3D[];
    needsRender: boolean;
  } | null>(null);

  const resetCamera = () => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.camera.position.set(5.2, 4.2, 6.2);
    ctx.controls.target.set(0, 0, 0);
    ctx.controls.update();
    ctx.needsRender = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context.');
      return;
    }

    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSoftwareGl ? 1.25 : 2));
    renderer.setSize(container.clientWidth || 720, heightPx);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d16');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 720) / heightPx,
      0.1,
      200,
    );
    camera.position.set(5.2, 4.2, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 35;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(6, 9, 7);
    scene.add(keyLight);

    const grid = new THREE.GridHelper(10, 10, 0x334155, 0x1e293b);
    grid.position.y = -2.2;
    scene.add(grid);

    const axes = new THREE.AxesHelper(2.2);
    scene.add(axes);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    const state = {
      renderer,
      scene,
      camera,
      controls,
      contentGroup,
      keyLight,
      ambientLight,
      pickables: [] as THREE.Object3D[],
      needsRender: true,
    };
    sceneRefs.current = state;

    controls.addEventListener('change', () => {
      state.needsRender = true;
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let lastPick = 0;

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastPick < 40) return;
      lastPick = now;
      if (state.pickables.length === 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(state.pickables, false);
      if (hits.length > 0 && hits[0].object.userData.label) {
        setHoverInfo(String(hits[0].object.userData.label));
      } else if (hits.length > 0) {
        const pt = hits[0].point;
        setHoverInfo(`(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}, ${pt.z.toFixed(2)})`);
      } else {
        setHoverInfo(null);
      }
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 720;
      camera.aspect = w / heightPx;
      camera.updateProjectionMatrix();
      renderer.setSize(w, heightPx);
      state.needsRender = true;
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const moved = controls.update();
      if (moved || state.needsRender) {
        renderer.render(scene, camera);
        state.needsRender = false;
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      disposeObject3D(scene);
      envTarget.dispose();
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, [heightPx]);

  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.keyLight.intensity = lightIntensity;
    ctx.ambientLight.intensity = 0.35 + lightIntensity * 0.25;
    ctx.needsRender = true;
  }, [lightIntensity]);

  // Rebuild 3D geometry cleanly whenever payload, colormap, or wireframe changes
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const { contentGroup } = ctx;
    disposeObject3D(contentGroup);
    contentGroup.clear();
    ctx.pickables = [];

    const mode = payload.mode;

    if ((mode === 'math_3d' || mode === 'wave_2d') && payload.x && payload.y && payload.z) {
      const xs = payload.x;
      const ys = payload.y as number[];
      const zs = payload.z;
      const nx = xs.length;
      const ny = ys.length;
      const flat = zs.flat();
      const zMin = Math.min(...flat);
      const zMax = Math.max(...flat);
      const zSpan = Math.max(1e-4, zMax - zMin);
      const xSpan = Math.max(1e-4, xs[nx - 1] - xs[0]);
      const ySpan = Math.max(1e-4, ys[ny - 1] - ys[0]);
      const effCmap: ColormapName = mode === 'wave_2d' && colormap === 'viridis' ? 'coolwarm' : colormap;

      const positions: number[] = [];
      const colors: number[] = [];
      const indices: number[] = [];

      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const px = ((xs[i] - xs[0]) / xSpan - 0.5) * 5.4;
          const pz = ((ys[j] - ys[0]) / ySpan - 0.5) * 5.4;
          const zv = zs[j]?.[i] ?? 0;
          const normZ = (zv - zMin) / zSpan;
          const py = (normZ - 0.5) * 2.6;
          positions.push(px, py, pz);
          const [r, g, b] = sampleColormap(normZ, effCmap);
          colors.push(r, g, b);
        }
      }
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = j * nx + i;
          const b = a + 1;
          const c = (j + 1) * nx + i;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.42,
        metalness: 0.08,
        side: THREE.DoubleSide,
        wireframe,
      });
      const mesh = new THREE.Mesh(geom, mat);
      contentGroup.add(mesh);
      ctx.pickables.push(mesh);
    } else if (mode === 'physics_lorenz' && payload.trail && payload.trail.length > 1) {
      const pts = payload.trail.map(
        (p) => new THREE.Vector3(p[0] * 0.11, (p[2] - 25) * 0.11, p[1] * 0.11),
      );
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
      contentGroup.add(new THREE.Line(geom, mat));

      const head = pts[pts.length - 1];
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.35 }),
      );
      sphere.position.copy(head);
      sphere.userData.label = `Lorenz State (${payload.current?.join(', ') ?? ''})`;
      contentGroup.add(sphere);
      ctx.pickables.push(sphere);
    } else if ((mode === 'chemistry_molecule' || mode === 'bio_dna_protein_3d') && payload.atoms) {
      const atoms = payload.atoms;
      const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.3 });
      for (const [ai, bi, order] of payload.bonds || []) {
        const a = atoms[ai];
        const b = atoms[bi];
        if (!a || !b) continue;
        const cyl = createCylinderBetween(
          new THREE.Vector3(a.x, a.y, a.z),
          new THREE.Vector3(b.x, b.y, b.z),
          order === 1 ? 0.045 : 0.065 * Math.min(2, order),
          bondMat,
        );
        contentGroup.add(cyl);
      }
      for (const a of atoms) {
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(a.color),
          roughness: 0.3,
          metalness: 0.15,
          wireframe,
        });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(a.radius * 1.05, 20, 20), mat);
        sphere.position.set(a.x, a.y, a.z);
        sphere.userData.label = `${a.element} (${a.x.toFixed(2)}, ${a.y.toFixed(2)}, ${a.z.toFixed(2)})`;
        contentGroup.add(sphere);
        ctx.pickables.push(sphere);
      }
    } else if (mode === 'chemistry_orbital' && payload.points && payload.phases) {
      const pos: number[] = [];
      const col: number[] = [];
      payload.points.forEach((p, idx) => {
        pos.push(p[0] * 0.28, p[2] * 0.28, p[1] * 0.28);
        const sign = payload.phases![idx] >= 0;
        col.push(sign ? 0.22 : 0.98, sign ? 0.74 : 0.45, sign ? 0.97 : 0.09);
      });
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const ptsMat = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.85 });
      contentGroup.add(new THREE.Points(geom, ptsMat));
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.5 }),
      );
      nucleus.userData.label = 'Hydrogen Nucleus (1p⁺)';
      contentGroup.add(nucleus);
      ctx.pickables.push(nucleus);
    } else if (mode === 'math_linear_3d' && payload.base_vertices && payload.transformed_vertices && payload.edges) {
      const bv = payload.base_vertices;
      const tv = payload.transformed_vertices;
      const basePts: THREE.Vector3[] = [];
      const transPts: THREE.Vector3[] = [];
      for (const [e0, e1] of payload.edges) {
        basePts.push(new THREE.Vector3(...bv[e0]), new THREE.Vector3(...bv[e1]));
        transPts.push(new THREE.Vector3(...tv[e0]), new THREE.Vector3(...tv[e1]));
      }
      contentGroup.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(basePts),
          new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.5 }),
        ),
      );
      contentGroup.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(transPts),
          new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
        ),
      );
      for (const bvec of payload.basis_vectors || []) {
        const dir = new THREE.Vector3(...bvec.vec);
        const len = Math.max(0.1, dir.length());
        const arrow = new THREE.ArrowHelper(dir.clone().normalize(), new THREE.Vector3(0, 0, 0), len, bvec.color, 0.2, 0.1);
        contentGroup.add(arrow);
      }
    } else if (mode === 'math_geometry_3d' && payload.vertices && payload.edges) {
      const verts = payload.vertices.map((v) => new THREE.Vector3(...v));
      const edgePts: THREE.Vector3[] = [];
      for (const [e0, e1] of payload.edges) {
        edgePts.push(verts[e0], verts[e1]);
      }
      contentGroup.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(edgePts),
          new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
        ),
      );
      if (payload.faces) {
        const triIndices: number[] = [];
        for (const f of payload.faces) {
          for (let i = 1; i < f.length - 1; i++) {
            triIndices.push(f[0], f[i], f[i + 1]);
          }
        }
        const fGeom = new THREE.BufferGeometry();
        fGeom.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(verts.flatMap((v) => [v.x, v.y, v.z]), 3),
        );
        fGeom.setIndex(triIndices);
        fGeom.computeVertexNormals();
        contentGroup.add(
          new THREE.Mesh(
            fGeom,
            new THREE.MeshStandardMaterial({
              color: 0x0ea5e9,
              transparent: true,
              opacity: 0.35,
              roughness: 0.25,
              side: THREE.DoubleSide,
              wireframe,
            }),
          ),
        );
      }
      const vMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });
      verts.forEach((v, idx) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), vMat);
        s.position.copy(v);
        s.userData.label = `Vertex ${idx} (${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;
        contentGroup.add(s);
        ctx.pickables.push(s);
      });
    } else if (mode === 'bio_cell_3d' && payload.organelles) {
      const memR = payload.membrane_radius ?? 2.2;
      const memMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(payload.membrane_color || '#38bdf8'),
        transparent: true,
        opacity: 0.18,
        roughness: 0.15,
        side: THREE.DoubleSide,
        wireframe,
      });
      contentGroup.add(new THREE.Mesh(new THREE.SphereGeometry(memR, 28, 28), memMat));
      for (const org of payload.organelles) {
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(org.color),
          roughness: 0.35,
          metalness: 0.1,
        });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(org.r, 20, 20), mat);
        mesh.position.set(org.x, org.y, org.z);
        mesh.userData.label = `${org.name} — ${org.role}`;
        contentGroup.add(mesh);
        ctx.pickables.push(mesh);
      }
    }

    ctx.needsRender = true;
  }, [payload, colormap, wireframe]);

  if (webglError) {
    return (
      <div className="h-[460px] flex items-center justify-center bg-slate-950 text-slate-300 text-sm rounded-lg p-6">
        {webglError}
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-lg bg-[#090d16]">
      <div ref={mountRef} style={{ height: `${heightPx}px` }} className="w-full cursor-grab active:cursor-grabbing" />

      {/* 3D Overlay HUD */}
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={resetCamera}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-slate-900/90 border border-slate-700 text-slate-200 hover:bg-slate-800 rounded-md"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Reset Orbit</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] bg-slate-900/90 border border-slate-700 text-slate-200 rounded-md">
          <SunMedium className="w-3 h-3 text-amber-400" aria-hidden="true" />
          <input
            aria-label="3D Lighting Intensity"
            type="range"
            min={0.3}
            max={2.2}
            step={0.1}
            value={lightIntensity}
            onChange={(e) => setLightIntensity(parseFloat(e.target.value))}
            className="w-16 h-1"
          />
        </div>
      </div>

      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <span className="text-[11px] font-mono bg-slate-900/90 border border-slate-700/80 text-slate-300 px-2.5 py-1 rounded">
          {hoverInfo ? hoverInfo : 'Three.js WebGL · Drag to orbit · Scroll to zoom'}
        </span>
      </div>
    </div>
  );
}
