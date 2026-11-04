import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/** WebGL STL viewer. Pass a URL or a local File. Drag to rotate, scroll to zoom. */
export default function StlViewer({ src, height = 320 }: { src: string | File; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    setErr(null);
    const w = el.clientWidth || 400;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, height);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / height, 0.1, 5000);
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9); dir.position.set(1, 1, 1); scene.add(dir);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    let raf = 0; let disposed = false;
    const loop = () => { controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };

    const onGeom = (g: THREE.BufferGeometry) => {
      if (disposed) return;
      g.computeVertexNormals(); g.center(); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.55, metalness: 0.05 }));
      scene.add(mesh);
      const r = g.boundingSphere?.radius || 10;
      camera.position.set(0, 0, r * 2.6); camera.near = r / 100; camera.far = r * 100; camera.updateProjectionMatrix();
      loop();
    };
    const loader = new STLLoader();
    if (typeof src === "string") loader.load(src, onGeom, undefined, () => setErr("Could not load this 3D file."));
    else src.arrayBuffer().then((b) => onGeom(loader.parse(b))).catch(() => setErr("Could not read this 3D file."));

    return () => {
      disposed = true; cancelAnimationFrame(raf); controls.dispose(); renderer.dispose();
      scene.traverse((o: any) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      el.removeChild(renderer.domElement);
    };
  }, [src, height]);

  return (
    <div className="relative rounded-md border bg-muted/30" style={{ height }}>
      <div ref={ref} className="h-full w-full" />
      {err && <p className="absolute inset-0 grid place-items-center text-sm text-destructive">{err}</p>}
    </div>
  );
}
