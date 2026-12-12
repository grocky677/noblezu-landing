import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { motion, setShown } from "../motion";

type Materials = {
  body: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  shadow: THREE.MeshBasicMaterial;
  led: THREE.MeshBasicMaterial;
  lamp: THREE.MeshStandardMaterial;
};

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function makeMaterials(): Materials {
  return {
    body: new THREE.MeshPhysicalMaterial({
      color: 0x16161e,
      metalness: 0.94,
      roughness: 0.32,
      clearcoat: 0.4,
      clearcoatRoughness: 0.42,
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xc6a15b,
      metalness: 1,
      roughness: 0.25,
      emissive: 0x3a2c12,
      emissiveIntensity: 0.2,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xc9d0d8,
      metalness: 1,
      roughness: 0.16,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x1a2730,
      metalness: 0.4,
      roughness: 0.08,
      transparent: true,
      opacity: 0.7,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x09090b,
      metalness: 0.15,
      roughness: 0.72,
    }),
    shadow: new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
    led: new THREE.MeshBasicMaterial({ color: 0x10b981 }),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xf5e2b8,
      emissive: 0xf5e2b8,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
  };
}

function buildHvac(materials: Materials) {
  const group = new THREE.Group();
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.28, 1.05), materials.body);
  cabinet.position.y = 0.08;
  group.add(cabinet);

  for (const [x, z] of [
    [-0.56, -0.51],
    [0.56, -0.51],
    [-0.56, 0.51],
    [0.56, 0.51],
  ] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.34, 0.04), materials.gold);
    post.position.set(x, 0.08, z);
    group.add(post);
  }

  for (let i = 0; i < 7; i += 1) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.018, 0.02), materials.chrome);
    louver.position.set(0, -0.32 + i * 0.1, 0.54);
    group.add(louver);
  }

  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 40), materials.body);
  cowl.position.y = 0.78;
  group.add(cowl);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 10, 40), materials.gold);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.85;
  group.add(lip);

  const fan = new THREE.Group();
  fan.position.y = 0.84;
  for (let i = 0; i < 5; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.012, 0.09), materials.chrome);
    blade.position.x = 0.02;
    blade.rotation.y = (i / 5) * Math.PI * 2;
    fan.add(blade);
  }
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), materials.gold));
  group.add(fan);
  group.userData.fan = fan;

  for (const x of [-0.36, 0.36]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.88), materials.chrome);
    foot.position.set(x, -0.58, 0);
    group.add(foot);
  }

  const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), materials.led);
  led.position.set(0.4, 0.52, 0.54);
  group.add(led);
  return group;
}

function buildCar(materials: Materials) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.36, 1.02), materials.body);
  body.position.y = -0.08;
  group.add(body);

  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.07, 1.06), materials.chrome);
  skirt.position.y = -0.26;
  group.add(skirt);

  const windshield = materials.glass.clone();
  windshield.color.set(0xc5d5df);
  windshield.opacity = 0.72;
  windshield.metalness = 0.05;
  windshield.roughness = 0.08;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.78), windshield);
  glass.position.set(-0.16, 0.3, 0);
  group.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.84), materials.body);
  roof.position.set(-0.16, 0.48, 0);
  group.add(roof);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.022, 1.04), materials.gold);
  stripe.position.y = 0.04;
  group.add(stripe);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.96), materials.body);
  hood.position.set(0.78, 0.12, 0);
  group.add(hood);

  for (const z of [-0.32, 0.32]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.16), materials.lamp);
    lamp.position.set(1.18, -0.02, z);
    group.add(lamp);
  }

  const wheels: THREE.Object3D[] = [];
  for (const [x, z] of [
    [0.68, 0.48],
    [0.68, -0.48],
    [-0.72, 0.48],
    [-0.72, -0.48],
  ] as const) {
    const axle = new THREE.Group();
    axle.position.set(x, -0.22, z);
    axle.rotation.x = Math.PI / 2;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 28), materials.rubber);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.132, 20), materials.gold);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 12), materials.chrome);
    axle.add(tire, rim, cap);
    group.add(axle);
    wheels.push(tire, rim, cap);
  }
  group.userData.wheels = wheels;
  group.position.y = 0.12;
  return group;
}

function buildAppliance(materials: Materials) {
  const group = new THREE.Group();
  [-0.44, 0.44].forEach((x, index) => {
    const unit = new THREE.Group();
    unit.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.18, 0.72), materials.body));

    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 36), materials.chrome);
    door.rotation.x = Math.PI / 2;
    door.position.set(0, -0.06, 0.37);
    unit.add(door);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 36), materials.glass);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(0, -0.06, 0.38);
    unit.add(glass);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 36), materials.gold);
    ring.position.set(0, -0.06, 0.4);
    unit.add(ring);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 20, Math.PI), materials.gold);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.28, 0.12, 0.38);
    unit.add(handle);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.02), materials.chrome);
    panel.position.set(0, 0.46, 0.37);
    unit.add(panel);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), materials.led);
    led.position.set(-0.14 + index * 0.05, 0.46, 0.39);
    unit.add(led);

    unit.position.set(x, 0.02, 0);
    group.add(unit);
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.76), materials.chrome);
  plinth.position.y = -0.6;
  group.add(plinth);
  return group;
}

function weight(index: number, focus: number) {
  const distance = Math.abs(index - focus);
  const shaped = Math.max(0, 1 - distance);
  return shaped * shaped * (3 - 2 * shaped);
}

function Fallback() {
  return (
    <div className="grid h-full grid-cols-3 items-end gap-3 p-4" aria-hidden="true">
      <FallbackUnit title="AC">
        <rect x="18" y="16" width="44" height="58" rx="3" />
        <circle cx="40" cy="28" r="10" />
        <path d="M24 46h32M24 54h32M24 62h32" />
      </FallbackUnit>
      <FallbackUnit title="Car">
        <path d="M10 48h60l-6 10H16z" />
        <path d="M22 48l6-14h20l8 14" />
        <circle cx="24" cy="58" r="6" />
        <circle cx="54" cy="58" r="6" />
      </FallbackUnit>
      <FallbackUnit title="Washer">
        <rect x="16" y="14" width="22" height="60" rx="2" />
        <rect x="42" y="14" width="22" height="60" rx="2" />
        <circle cx="27" cy="46" r="7" />
        <circle cx="53" cy="46" r="7" />
      </FallbackUnit>
    </div>
  );
}

function FallbackUnit({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="text-center">
      <svg viewBox="0 0 80 80" className="mx-auto h-28 w-full text-[#E6C98A]" fill="none" stroke="currentColor" strokeWidth="1.4">
        {children}
      </svg>
      <figcaption className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#C8BBA8]">{title}</figcaption>
    </figure>
  );
}

export function Scene3D() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(() => !webglAvailable());

  useEffect(() => {
    if (failed) return;
    const wrap = wrapRef.current;
    if (!wrap) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    camera.position.set(0, 0.62, 7.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = environment.texture;

    scene.add(new THREE.AmbientLight(0xfff6ea, 0.28));
    const key = new THREE.DirectionalLight(0xfff3e2, 2.5);
    key.position.set(3.4, 4.8, 4.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xe6c98a, 2.8);
    rim.position.set(-4.4, 2.4, -3.4);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0x9eb0c4, 0.55);
    fill.position.set(0.5, 0.2, 5);
    scene.add(fill);

    const spot = new THREE.SpotLight(0xf5e2b8, 18, 16, 0.38, 0.45, 1);
    spot.position.set(0, 3.6, 3.4);
    scene.add(spot);
    scene.add(spot.target);

    const materials = makeMaterials();
    const models = [buildHvac(materials), buildCar(materials), buildAppliance(materials)];
    const homes = [
      new THREE.Vector3(-2.15, 0, -0.15),
      new THREE.Vector3(0.02, 0, 0.12),
      new THREE.Vector3(2.15, 0, -0.12),
    ];
    const baseYaw = [0.4, 0.62, -0.38];
    models.forEach((model, index) => {
      model.position.copy(homes[index]);
      scene.add(model);
    });

    const shadows = models.map(() => {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.78, 32), materials.shadow.clone());
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = -0.78;
      scene.add(mesh);
      return mesh;
    });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let focusMix = motion.focusHeld ? motion.focus : 0;
    let alive = true;
    let visible = true;

    const resize = () => {
      const width = wrap.clientWidth || 1;
      const height = wrap.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(wrap);
    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.02 },
    );
    intersection.observe(wrap);

    const onLost = (event: Event) => {
      event.preventDefault();
      alive = false;
      setFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!alive) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const desired = motion.focusHeld ? motion.focus : motion.page * 2;
      focusMix = THREE.MathUtils.damp(focusMix, desired, reduced ? 20 : 3.2, dt);
      setShown(Math.round(Math.max(0, Math.min(2, focusMix))));

      const fan = models[0].userData.fan as THREE.Group | undefined;
      if (fan && !reduced) fan.rotation.y += dt * 0.9;
      const wheels = models[1].userData.wheels as THREE.Object3D[] | undefined;
      if (wheels && !reduced) {
        wheels.forEach((wheel) => {
          wheel.rotation.y += dt * 0.35;
        });
      }

      models.forEach((model, index) => {
        const influence = weight(index, focusMix);
        const home = homes[index];
        const bob = reduced ? 0 : Math.sin(elapsed * 0.65 + index * 1.4) * 0.03;
        model.position.x = THREE.MathUtils.lerp(home.x, home.x * 0.62, influence);
        model.position.y = bob + (index === 1 ? 0.12 : 0);
        model.position.z = THREE.MathUtils.lerp(home.z, 0.4, influence);
        const scale = THREE.MathUtils.lerp(0.78, 1.02, influence);
        model.scale.setScalar(scale);
        const sway = reduced ? 0 : Math.sin(elapsed * 0.45 + index) * 0.1;
        model.rotation.y = baseYaw[index] + sway + motion.page * 0.28 + (reduced ? 0 : motion.pointerX * 0.14);
        shadows[index].position.x = model.position.x;
        shadows[index].position.z = model.position.z;
        shadows[index].scale.setScalar(0.75 + influence * 0.2);
        (shadows[index].material as THREE.MeshBasicMaterial).opacity = 0.22 + influence * 0.2;
      });

      const lower = Math.max(0, Math.min(2, Math.floor(focusMix)));
      const upper = Math.min(2, lower + 1);
      const blend = focusMix - lower;
      const aimX = THREE.MathUtils.lerp(models[lower].position.x, models[upper].position.x, blend);
      spot.target.position.set(aimX, 0.15, 0.2);
      spot.position.x = aimX * 0.35 + (reduced ? 0 : motion.pointerX * 0.4);
      spot.intensity = 14 + weight(Math.round(focusMix), focusMix) * 10;

      const pointerX = reduced ? 0 : motion.pointerX;
      const pointerY = reduced ? 0 : motion.pointerY;
      camera.position.x = pointerX * 0.22;
      camera.position.y = 0.62 - pointerY * 0.08;
      camera.position.z = 7.45 - motion.page * 0.35;
      camera.lookAt(0, 0.02, 0);

      if (visible) renderer.render(scene, camera);
    };
    tick();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      environment.dispose();
      pmrem.dispose();
      const unique = new Set<THREE.Material>();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((item) => unique.add(item));
        else if (material) unique.add(material);
      });
      unique.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [failed]);

  return (
    <div ref={wrapRef} className="studio-frame relative h-[280px] w-full sm:h-[360px] lg:h-[420px]" data-testid="scene">
      {failed ? <Fallback /> : null}
      <p className="sr-only">
        A studio view of three objects Noblezu intakes: an air-conditioning condenser, a car, and a front-load washer and dryer. If the 3D view is unavailable, line drawings stand in for them.
      </p>
    </div>
  );
}
