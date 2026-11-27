import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export { THREE, RoomEnvironment, RoundedBoxGeometry };

export const TAU = Math.PI * 2;

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

export function prefersReducedMotion() {
  return motionQuery.matches;
}

export function damp(current, target, lambda, delta) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * delta));
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function roundedBox(width, height, depth, radius = 0.08, segments = 3) {
  return new RoundedBoxGeometry(width, height, depth, segments, radius);
}

/**
 * Create a canvas-backed texture and a redraw helper.
 * Drawing is deferred until after document fonts become available where possible.
 */
export function makeCanvasSurface(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;

  function draw(customPaint = paint, clear = true) {
    if (!ctx) return;

    if (clear) {
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.letterSpacing = "0px";
      ctx.lineWidth = 1;
    }

    customPaint(ctx, width, height);
    texture.needsUpdate = true;
  }

  draw();

  return { canvas, ctx, texture, draw };
}

export function whenFontsReady(callback) {
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready
      .then(() => window.requestAnimationFrame(callback))
      .catch(() => {});
  } else {
    window.setTimeout(callback, 180);
  }
}

let glowTexture = null;

export function getGlowTexture() {
  if (glowTexture) return glowTexture;

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.16, "rgba(255,255,255,0.92)");
  gradient.addColorStop(0.4, "rgba(255,255,255,0.32)");
  gradient.addColorStop(0.72, "rgba(255,255,255,0.06)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

export function makeGlowSprite(color = 0xffffff, scale = 1, opacity = 0.7) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

let shadowTexture = null;

export function getShadowTexture() {
  if (shadowTexture) return shadowTexture;

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 63);
  gradient.addColorStop(0, "rgba(0,0,0,0.62)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.26)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  shadowTexture = new THREE.CanvasTexture(canvas);
  return shadowTexture;
}

export function addContactShadow(
  parent,
  { x = 0, y = 0, z = 0, width = 2, height = 2, opacity = 0.55 } = {}
) {
  const material = new THREE.MeshBasicMaterial({
    map: getShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createDust(count = 80, spread = 7) {
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * spread;
    positions[i3 + 1] = (Math.random() - 0.5) * spread * 0.72;
    positions[i3 + 2] = (Math.random() - 0.5) * spread * 0.55;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0xd9e6ff,
    size: 0.018,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    sizeAttenuation: true,
    toneMapped: false,
  });

  return new THREE.Points(geometry, material);
}

export function makeChrome(color = 0xdfe8f7, roughness = 0.16) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 1,
    roughness,
    envMapIntensity: 1.65,
  });
}

export function makeDarkMetal(color = 0x0b0d18, roughness = 0.26) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.84,
    roughness,
    envMapIntensity: 1.15,
  });
}

export function makeMatte(color = 0x080a14, roughness = 0.72) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.12,
    roughness,
    envMapIntensity: 0.7,
  });
}

export function makeScreenMaterial(texture) {
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    toneMapped: false,
    side: THREE.FrontSide,
  });
}

/**
 * Place a front-facing perspective camera far enough back to frame a design.
 * The calculation is intentionally conservative and only adjusts Z.
 */
export function fitCamera(
  camera,
  { width, height, aspect = camera.aspect, padding = 1.12, rise = 0, target = null } = {}
) {
  const halfFov = THREE.MathUtils.degToRad(camera.fov) / 2;
  const distForHeight = (height * padding * 0.5) / Math.tan(halfFov);
  const distForWidth =
    (width * padding * 0.5) / (Math.tan(halfFov) * Math.max(0.2, aspect));
  const distance = Math.max(distForHeight, distForWidth);

  camera.position.set(0, rise, distance);
  camera.lookAt(target ?? new THREE.Vector3(0, 0, 0));
  camera.updateProjectionMatrix();
  return distance;
}

/**
 * Shared WebGL stage: renderer, camera, environment, pointer orbit and render loop.
 * Every scene supplies its own update loop with stage.onUpdate().
 */
export function createStage(canvas, options = {}) {
  const container = canvas.closest(".stage");

  if (!container) return null;

  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });

    if (!renderer.getContext()) throw new Error("WebGL context unavailable");
  } catch (error) {
    container.classList.add("is-fallback");
    return null;
  }

  const maxDpr = options.maxDpr ?? 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure ?? 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(options.fov ?? 32, 1, 0.1, 90);
  const cameraTarget = new THREE.Vector3(...(options.target ?? [0, 0, 0]));

  if (options.camera) camera.position.fromArray(options.camera);
  else camera.position.set(0, 1.2, 8);

  camera.lookAt(cameraTarget);

  const root = new THREE.Group();
  scene.add(root);

  const accentColor = new THREE.Color(options.accent ?? 0x5ee7ff);

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.035);
    scene.environment = environment.texture;
    scene.environmentIntensity = options.environmentIntensity ?? 0.82;
    room.dispose();
    pmrem.dispose();
  } catch (error) {
    // Lighting falls back to the scene lights below.
  }

  const hemi = new THREE.HemisphereLight(0xe7f1ff, 0x02030b, 0.9);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xeaf3ff, 2.15);
  key.position.set(4.5, 6.5, 6);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x8fb0ff, 0.8);
  fill.position.set(-6, 1.5, 3.5);
  scene.add(fill);

  const rim = new THREE.PointLight(accentColor, 30, 13, 2);
  rim.position.set(-2.6, 2.2, 2.4);
  scene.add(rim);

  const under = new THREE.PointLight(0x6d46ff, 16, 10, 2);
  under.position.set(3.2, -2.5, 2);
  scene.add(under);

  const pointer = new THREE.Vector2(0, 0);
  const smoothPointer = new THREE.Vector2(0, 0);
  const drag = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    maxX: options.maxDragX ?? 0.7,
    maxY: options.maxDragY ?? 0.32,
  };

  const interaction = {
    isDown: false,
    moved: false,
    pointer,
  };

  let isDown = false;
  let moved = false;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;
  let lastEvent = null;

  const tapHandlers = [];
  const resizeHandlers = [];
  const raycaster = new THREE.Raycaster();

  const setPointerFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    lastEvent = event;
  };

  const setPointerOutside = () => {
    pointer.set(2, 2);
    smoothPointer.set(2, 2);
  };

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target !== canvas) return;

    isDown = true;
    moved = false;
    interaction.isDown = true;
    interaction.moved = false;
    startX = event.clientX;
    startY = event.clientY;
    lastX = event.clientX;
    lastY = event.clientY;
    setPointerFromEvent(event);
    smoothPointer.copy(pointer);
    container.classList.add("is-dragging");
  };

  const onPointerMove = (event) => {
    if (!isDown) {
      if (event.target === canvas) setPointerFromEvent(event);
      return;
    }

    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;

    if (
      Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY) >
      6
    ) {
      moved = true;
      interaction.moved = true;
    }

    drag.targetX = clamp(drag.targetX + dx * 0.0042, -drag.maxX, drag.maxX);
    drag.targetY = clamp(drag.targetY + dy * 0.0028, -drag.maxY, drag.maxY);
    setPointerFromEvent(event);
  };

  const finishPointer = (event, cancelled = false) => {
    if (!isDown) return;
    const shouldTap = !cancelled && !moved;

    isDown = false;
    interaction.isDown = false;
    container.classList.remove("is-dragging");

    if (shouldTap) {
      smoothPointer.copy(pointer);
      for (const handler of tapHandlers) handler(event);
    }
  };

  const onPointerUp = (event) => finishPointer(event, false);
  const onPointerCancel = (event) => finishPointer(event, true);

  const onPointerLeave = () => {
    if (!isDown) setPointerOutside();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  window.addEventListener("pointercancel", onPointerCancel, { passive: true });
  canvas.addEventListener("pointerleave", onPointerLeave);

  let frameId = null;
  let isVisible = true;
  let hasRendered = false;
  let updateFn = () => {};
  let lastTimestamp = performance.now();
  let elapsedTime = 0;

  const render = () => {
    renderer.render(scene, camera);
    if (!hasRendered) {
      hasRendered = true;
      container.classList.add("is-ready");
    }
  };

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    for (const handler of resizeHandlers) handler({ width, height });

    render();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = Boolean(entry && entry.isIntersecting);
    },
    { rootMargin: "120px 0px" }
  );
  intersectionObserver.observe(container);

  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      container.classList.add("is-fallback");
      if (frameId) window.cancelAnimationFrame(frameId);
    },
    false
  );

  function animate(timestamp = performance.now()) {
    frameId = window.requestAnimationFrame(animate);

    if (!isVisible || document.hidden) {
      lastTimestamp = timestamp;
      return;
    }

    const frameDelta = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    // Guard against the first frame and tabs returning from a long sleep.
    const delta = Math.min(Math.max(frameDelta, 0), 0.05);
    elapsedTime += delta;

    smoothPointer.lerp(pointer, 1 - Math.exp(-delta * 11));
    drag.x = damp(drag.x, drag.targetX, 7, delta);
    drag.y = damp(drag.y, drag.targetY, 7, delta);

    updateFn(delta, elapsedTime);
    render();
  }

  resize();

  return {
    THREE,
    scene,
    camera,
    renderer,
    root,
    container,
    canvas,
    pointer: smoothPointer,
    rawPointer: pointer,
    interaction,
    drag,
    raycaster,
    stage: null,
    accent: accentColor,
    onUpdate(callback) {
      updateFn = callback;
      return this;
    },
    onResize(callback) {
      resizeHandlers.push(callback);
      callback({
        width: Math.max(1, container.clientWidth),
        height: Math.max(1, container.clientHeight),
      });
    },
    onTap(callback) {
      tapHandlers.push(callback);
    },
    setHovering(value) {
      container.classList.toggle("is-hovering", Boolean(value));
    },
    raycast(objects, pointerOverride) {
      raycaster.setFromCamera(pointerOverride ?? smoothPointer, camera);
      return raycaster.intersectObjects(objects, true);
    },
    start() {
      if (frameId !== null) return;
      lastTimestamp = performance.now();
      animate(lastTimestamp);
    },
    renderOnce: render,
  };
}
