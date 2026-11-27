import {
  THREE,
  createStage,
  makeCanvasSurface,
  makeScreenMaterial,
  makeChrome,
  makeDarkMetal,
  makeMatte,
  roundedBox,
  makeGlowSprite,
  createDust,
  whenFontsReady,
  prefersReducedMotion,
  fitCamera,
  damp,
} from "./stage.js?v=20261127-theme";
import { paintBroadcast } from "./textures.js?v=20261127-theme";

const canvas = document.querySelector("[data-obs-scene]");

if (canvas) {
  const stage = createStage(canvas, {
    fov: 32,
    camera: [0, 0.2, 9],
    target: [0, 0, 0],
    accent: 0x7a9cff,
    exposure: 1.14,
    maxDragX: 0.42,
    maxDragY: 0.18,
  });

  if (stage) {
    const sceneRoot = new THREE.Group();
    stage.root.add(sceneRoot);

    const backgroundGlow = makeGlowSprite(0x6d46ff, 7.4, 0.12);
    backgroundGlow.position.set(0.9, 0.3, -2.2);
    stage.scene.add(backgroundGlow);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.0035, 6, 180),
      new THREE.MeshBasicMaterial({
        color: 0xd5e0f2,
        transparent: true,
        opacity: 0.12,
        toneMapped: false,
      })
    );
    halo.position.z = -1.45;
    halo.rotation.z = 0.1;
    sceneRoot.add(halo);

    const backSlats = new THREE.Group();
    const slatMaterial = new THREE.MeshBasicMaterial({
      color: 0xdce9ff,
      transparent: true,
      opacity: 0.07,
      toneMapped: false,
    });
    for (let i = 0; i < 5; i += 1) {
      const slat = new THREE.Mesh(
        new THREE.PlaneGeometry(0.012, 3.3),
        slatMaterial
      );
      slat.position.set(-1.3 + i * 0.74, 0.15, -1.35);
      slat.rotation.z = 0.18;
      backSlats.add(slat);
    }
    sceneRoot.add(backSlats);

    /* ------------------------------------------------------------
       Monitor
       ------------------------------------------------------------ */

    const monitor = new THREE.Group();
    monitor.position.set(0, 0.35, 0);
    sceneRoot.add(monitor);

    const chromeRim = new THREE.Mesh(
      roundedBox(4.9, 3.0, 0.17, 0.11, 5),
      makeChrome(0xcfd9eb, 0.2)
    );
    chromeRim.position.z = -0.06;
    monitor.add(chromeRim);

    const monitorBody = new THREE.Mesh(
      roundedBox(4.76, 2.88, 0.18, 0.09, 5),
      makeDarkMetal(0x080c1d, 0.31)
    );
    monitor.add(monitorBody);

    const surface = makeCanvasSurface(1280, 720, (ctx, width, height) =>
      paintBroadcast(ctx, width, height, 1)
    );
    whenFontsReady(() => {
      surface.draw((ctx, width, height) =>
        paintBroadcast(ctx, width, height, activeCamera)
      );
    });

    const screenMaterial = makeScreenMaterial(surface.texture);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.47, 2.51), screenMaterial);
    screen.position.set(0, 0.01, 0.102);
    monitor.add(screen);

    const screenReflection = new THREE.Mesh(
      new THREE.PlaneGeometry(4.47, 2.51),
      new THREE.MeshPhysicalMaterial({
        color: 0x0a1222,
        metalness: 0.15,
        roughness: 0.12,
        transparent: true,
        opacity: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        depthWrite: false,
      })
    );
    screenReflection.position.set(0, 0.01, 0.108);
    monitor.add(screenReflection);

    const flash = new THREE.Mesh(
      new THREE.PlaneGeometry(4.47, 2.51),
      new THREE.MeshBasicMaterial({
        color: 0xdceaff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      })
    );
    flash.position.set(0, 0.01, 0.114);
    monitor.add(flash);

    const screenGlow = makeGlowSprite(0x5e7dff, 5.8, 0.18);
    screenGlow.position.set(0, 0.2, -0.7);
    monitor.add(screenGlow);

    // Corner registration ticks.
    const tickMaterial = new THREE.MeshBasicMaterial({
      color: 0x9cc5ff,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
    });

    [
      [-2.25, 1.27, 1, 1],
      [2.25, 1.27, -1, 1],
      [-2.25, -1.25, 1, -1],
      [2.25, -1.25, -1, -1],
    ].forEach(([x, y, sx, sy]) => {
      const horizontal = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.01), tickMaterial);
      horizontal.position.set(x, y, 0.115);
      monitor.add(horizontal);
      const vertical = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.12), tickMaterial);
      vertical.position.set(x + sx * 0.095, y - sy * 0.055, 0.115);
      monitor.add(vertical);
    });

    const monitorFoot = new THREE.Mesh(
      roundedBox(1.2, 0.16, 0.4, 0.05, 3),
      makeChrome(0x8e9bb2, 0.32)
    );
    monitorFoot.position.set(0, -1.52, -0.18);
    monitor.add(monitorFoot);

    /* ------------------------------------------------------------
       Camera
       ------------------------------------------------------------ */

    const cameraRig = new THREE.Group();
    cameraRig.position.set(-3.25, -0.58, 1.15);
    cameraRig.rotation.set(-0.07, 0.32, -0.04);
    sceneRoot.add(cameraRig);

    const cameraBaseRotation = cameraRig.rotation.clone();

    const cameraBody = new THREE.Mesh(
      roundedBox(1.18, 0.66, 0.75, 0.12, 4),
      makeDarkMetal(0x080d1c, 0.28)
    );
    cameraRig.add(cameraBody);

    const cameraTop = new THREE.Mesh(
      roundedBox(0.66, 0.1, 0.42, 0.05, 3),
      makeChrome(0xaebbd2, 0.3)
    );
    cameraTop.position.set(0, 0.36, -0.05);
    cameraRig.add(cameraTop);

    const lensBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.25, 0.48, 56),
      makeDarkMetal(0x040811, 0.22)
    );
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, 0.01, 0.55);
    cameraRig.add(lensBarrel);

    const lensRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.035, 16, 72),
      makeChrome(0xd2deee, 0.13)
    );
    lensRim.position.set(0, 0.01, 0.795);
    cameraRig.add(lensRim);

    const lensGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 40, 26),
      new THREE.MeshPhysicalMaterial({
        color: 0x030817,
        metalness: 0.7,
        roughness: 0.05,
        clearcoat: 1,
        envMapIntensity: 2.2,
      })
    );
    lensGlass.scale.z = 0.35;
    lensGlass.position.set(0, 0.01, 0.72);
    cameraRig.add(lensGlass);

    const lensGlint = new THREE.Mesh(
      new THREE.CircleGeometry(0.045, 24),
      new THREE.MeshBasicMaterial({
        color: 0xa9d8ff,
        transparent: true,
        opacity: 0.8,
        toneMapped: false,
      })
    );
    lensGlint.position.set(-0.065, 0.06, 0.805);
    cameraRig.add(lensGlint);

    const tally = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0x74e7ff,
        emissive: 0x1b76ff,
        emissiveIntensity: 5,
        toneMapped: false,
      })
    );
    tally.position.set(-0.43, 0.28, 0.34);
    cameraRig.add(tally);

    const cameraGlow = makeGlowSprite(0x6d8dff, 1.25, 0.19);
    cameraGlow.position.set(0, 0.02, 0.8);
    cameraRig.add(cameraGlow);

    const handlePoints = [
      new THREE.Vector3(-0.38, 0.4, -0.16),
      new THREE.Vector3(-0.44, 0.72, -0.2),
      new THREE.Vector3(0.1, 0.76, -0.2),
      new THREE.Vector3(0.34, 0.4, -0.16),
    ];
    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(handlePoints),
        32,
        0.028,
        7,
        false
      ),
      makeMatte(0x0b0e1b, 0.58)
    );
    cameraRig.add(handle);

    /* ------------------------------------------------------------
       Switcher panel
       ------------------------------------------------------------ */

    const switcher = new THREE.Group();
    switcher.position.set(0.35, -1.93, 0.5);
    switcher.rotation.x = -0.12;
    sceneRoot.add(switcher);

    const switcherBase = new THREE.Mesh(
      roundedBox(5.1, 0.55, 0.46, 0.08, 4),
      makeDarkMetal(0x070a16, 0.38)
    );
    switcher.add(switcherBase);

    const switcherRim = new THREE.Mesh(
      roundedBox(5.14, 0.58, 0.39, 0.09, 4),
      makeChrome(0x8996ac, 0.3)
    );
    switcherRim.position.z = -0.06;
    switcher.add(switcherRim);

    const labelSurface = makeCanvasSurface(512, 72, (ctx, width, height) => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(226,239,255,0.46)";
      ctx.font = '500 18px "SFMono-Regular", Consolas, monospace';
      ctx.textBaseline = "middle";
      ctx.letterSpacing = "5px";
      ctx.fillText("PROGRAM / PREVIEW", 18, height / 2);
      ctx.fillStyle = "#7a9cff";
      ctx.beginPath();
      ctx.arc(width - 52, height / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.267),
      makeScreenMaterial(labelSurface.texture)
    );
    label.position.set(-1.24, 0.02, 0.235);
    switcher.add(label);

    const keyMaterials = {
      red: new THREE.MeshStandardMaterial({
        color: 0x8f7cff,
        metalness: 0.2,
        roughness: 0.3,
        emissive: 0x241c64,
        emissiveIntensity: 1.5,
      }),
      bone: new THREE.MeshStandardMaterial({
        color: 0xdde8f8,
        metalness: 0.2,
        roughness: 0.35,
      }),
      dark: makeDarkMetal(0x171e34, 0.4),
    };

    const keyColors = ["red", "bone", "dark", "dark", "dark", "bone"];
    const keys = [];
    keyColors.forEach((color, index) => {
      const key = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.085, 0.055, 28),
        keyMaterials[color]
      );
      key.rotation.x = Math.PI / 2;
      key.position.set(0.5 + index * 0.32, 0.02, 0.25);
      switcher.add(key);
      keys.push(key);
    });

    const fader = new THREE.Group();
    const faderTrack = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.3, 0.02),
      new THREE.MeshBasicMaterial({
        color: 0xd9e4f5,
        transparent: true,
        opacity: 0.22,
        toneMapped: false,
      })
    );
    faderTrack.position.set(-0.42, 0.02, 0.235);
    fader.add(faderTrack);

    const faderKnob = new THREE.Mesh(
      roundedBox(0.16, 0.07, 0.1, 0.018, 2),
      makeChrome(0xd3dfef, 0.2)
    );
    faderKnob.position.set(-0.42, 0.11, 0.26);
    fader.add(faderKnob);
    switcher.add(fader);

    const keyGlow = makeGlowSprite(0x8f7cff, 0.7, 0.3);
    keyGlow.position.set(0.5, 0.02, 0.5);
    switcher.add(keyGlow);

    /* ------------------------------------------------------------
       Level meters
       ------------------------------------------------------------ */

    const meters = new THREE.Group();
    meters.position.set(3.03, 0.28, 0.55);
    meters.rotation.y = -0.12;
    sceneRoot.add(meters);

    const meterPanel = new THREE.Mesh(
      roundedBox(0.55, 2.5, 0.18, 0.08, 3),
      makeDarkMetal(0x080c1d, 0.4)
    );
    meters.add(meterPanel);

    const meterBars = [];
    const meterMaterials = [
      new THREE.MeshBasicMaterial({ color: 0x9d8cff, toneMapped: false }),
      new THREE.MeshBasicMaterial({
        color: 0xd7e6ff,
        transparent: true,
        opacity: 0.55,
        toneMapped: false,
      }),
    ];

    for (let column = 0; column < 2; column += 1) {
      for (let row = 0; row < 15; row += 1) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.055, 0.02),
          row > 11 ? meterMaterials[0] : meterMaterials[1]
        );
        bar.position.set(column === 0 ? -0.11 : 0.11, 1.02 - row * 0.14, 0.105);
        bar.userData.offset = row * 0.16 + column * 1.3;
        meters.add(bar);
        meterBars.push(bar);
      }
    }

    const meterTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.012, 0.021),
      new THREE.MeshBasicMaterial({ color: 0x9d8cff, toneMapped: false })
    );
    meterTop.position.set(0, 1.15, 0.105);
    meters.add(meterTop);

    /* ------------------------------------------------------------
       Small floating chrome bead / field dust
       ------------------------------------------------------------ */

    const dust = createDust(70, 8.4);
    dust.position.z = -1.2;
    stage.scene.add(dust);

    /* ------------------------------------------------------------
       Interaction
       ------------------------------------------------------------ */

    const status = document.querySelector("[data-scene-status]");
    const control = document.querySelector("[data-scene-action]");
    const controlLabel = control ? control.querySelector("[data-action-label]") : null;
    let activeCamera = 1;
    let flashAmount = 0;
    let pulse = 0;

    const setCamera = (cameraNumber) => {
      activeCamera = cameraNumber;
      surface.draw((ctx, width, height) =>
        paintBroadcast(ctx, width, height, activeCamera)
      );
      flashAmount = 1;

      if (status) {
        status.textContent = `PGM / CAM 0${activeCamera}`;
      }

      if (controlLabel) {
        controlLabel.textContent = `Cut to CAM ${activeCamera === 1 ? 2 : 1}`;
        control.setAttribute(
          "aria-label",
          `Cut program to camera ${activeCamera === 1 ? 2 : 1}`
        );
      }
    };

    if (control) {
      control.addEventListener("click", () => {
        setCamera(activeCamera === 1 ? 2 : 1);
        pulse = 1;
      });
    }

    stage.onResize(({ width, height }) => {
      const aspect = width / height;
      fitCamera(stage.camera, {
        width: 8.2,
        height: 4.9,
        aspect,
        padding: aspect < 1 ? 1.03 : 1.07,
        rise: 0.06,
      });

      sceneRoot.scale.setScalar(1);
    });

    stage.onUpdate((delta, elapsed) => {
      const motion = prefersReducedMotion() ? 0.12 : 1;
      const time = elapsed * motion;

      sceneRoot.rotation.y =
        stage.drag.x * 0.5 + Math.sin(time * 0.2) * 0.018 + stage.pointer.x * 0.025;
      sceneRoot.rotation.x =
        stage.drag.y * 0.5 + Math.cos(time * 0.16) * 0.012 - stage.pointer.y * 0.012;

      monitor.position.y = 0.35 + Math.sin(time * 0.62) * 0.025;
      monitor.rotation.z = Math.sin(time * 0.3) * 0.0035;

      cameraRig.rotation.y =
        cameraBaseRotation.y + stage.pointer.x * 0.07 + Math.sin(time * 0.42) * 0.018;
      cameraRig.rotation.x = cameraBaseRotation.x - stage.pointer.y * 0.045;

      halo.rotation.z = 0.1 + time * 0.012;
      backSlats.rotation.z = Math.sin(time * 0.2) * 0.008;

      flashAmount = damp(flashAmount, 0, 7, delta);
      flash.material.opacity = flashAmount * 0.21;

      pulse = damp(pulse, 0, 3.2, delta);
      keyGlow.material.opacity = 0.28 + pulse * 0.5;
      screenGlow.material.opacity = 0.15 + Math.sin(time * 0.8) * 0.02 + pulse * 0.12;
      tally.material.emissiveIntensity = 4 + Math.sin(time * 2.2) * 0.8;

      meterBars.forEach((bar, index) => {
        const signal =
          0.3 +
          Math.abs(
            Math.sin(time * (1.9 + (index % 4) * 0.22) + bar.userData.offset) *
              Math.cos(time * 0.7 + index)
          ) *
            0.8;
        bar.scale.x = 0.65 + signal * 0.5;
        bar.material.opacity = index > 11 ? 1 : 0.35 + signal * 0.5;
      });

      faderKnob.position.y = 0.11 + Math.sin(time * 0.55) * 0.026;
      dust.rotation.z = time * 0.006;
      lensGlint.material.opacity = 0.55 + Math.sin(time * 2.1) * 0.2;
    });

    stage.start();
  }
}
