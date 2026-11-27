import {
  THREE,
  TAU,
  createStage,
  makeCanvasSurface,
  makeScreenMaterial,
  makeChrome,
  makeDarkMetal,
  makeGlowSprite,
  roundedBox,
  createDust,
  whenFontsReady,
  prefersReducedMotion,
  fitCamera,
  damp,
} from "./stage.js?v=20261127-theme";
import { paintViewfinder, roundedRect } from "./textures.js?v=20261127-theme";

function paintReceiverLabel(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
  roundedRect(ctx, 2, 2, width - 4, height - 4, 28);
  ctx.fillStyle = "rgba(4,7,20,0.82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(159,198,255,0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "rgba(231,241,255,0.84)";
  ctx.font = '500 22px "SFMono-Regular", Consolas, monospace';
  ctx.letterSpacing = "3px";
  ctx.textBaseline = "middle";
  ctx.fillText("OBS RECEIVER", 32, height / 2);

  ctx.fillStyle = "#9fc6ff";
  ctx.beginPath();
  ctx.arc(width - 100, height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(231,241,255,0.56)";
  ctx.font = '400 19px "SFMono-Regular", Consolas, monospace';
  ctx.textAlign = "right";
  ctx.fillText("LOCAL", width - 34, height / 2);
}

const canvas = document.querySelector("[data-lan-scene]");

if (canvas) {
  const stage = createStage(canvas, {
    fov: 32,
    camera: [0, 0.2, 10],
    target: [0, 0.2, 0],
    accent: 0x9fc6ff,
    exposure: 1.06,
    maxDragX: 0.42,
    maxDragY: 0.2,
  });

  if (stage) {
    const sceneRoot = new THREE.Group();
    stage.root.add(sceneRoot);

    const backdropGlow = makeGlowSprite(0x6d46ff, 8.8, 0.1);
    backdropGlow.position.set(0, 0.2, -2.6);
    stage.scene.add(backdropGlow);

    const orbitA = new THREE.Mesh(
      new THREE.TorusGeometry(3.55, 0.0027, 6, 200),
      new THREE.MeshBasicMaterial({
        color: 0xd4e2f8,
        transparent: true,
        opacity: 0.11,
        toneMapped: false,
      })
    );
    orbitA.position.z = -1.5;
    sceneRoot.add(orbitA);

    const orbitB = new THREE.Mesh(
      new THREE.TorusGeometry(4.25, 0.0018, 6, 200),
      new THREE.MeshBasicMaterial({
        color: 0x8f7cff,
        transparent: true,
        opacity: 0.1,
        toneMapped: false,
      })
    );
    orbitB.position.z = -1.8;
    orbitB.rotation.z = 0.32;
    sceneRoot.add(orbitB);

    const gridPoints = [];
    for (let i = 0; i < 24; i += 1) {
      const angle = (i / 24) * TAU + 0.1;
      const radius = 4.6;
      gridPoints.push(
        new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.72, -1.4)
      );
    }
    const outerDots = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(gridPoints),
      new THREE.PointsMaterial({
        color: 0x9fc6ff,
        size: 0.037,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sceneRoot.add(outerDots);

    /* ------------------------------------------------------------
       OBS receiver / lens
       ------------------------------------------------------------ */

    const receiver = new THREE.Group();
    receiver.position.set(0, 0.08, 0);
    sceneRoot.add(receiver);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.0, 0.32, 96),
      makeDarkMetal(0x070a16, 0.22)
    );
    barrel.rotation.x = Math.PI / 2;
    receiver.add(barrel);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.055, 24, 140),
      makeChrome(0xd3deef, 0.13)
    );
    outerRing.position.z = 0.16;
    receiver.add(outerRing);

    const innerChrome = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.013, 12, 120),
      makeChrome(0x8d9ab3, 0.22)
    );
    innerChrome.position.z = 0.25;
    receiver.add(innerChrome);

    const signalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.007, 8, 120),
      new THREE.MeshBasicMaterial({
        color: 0x9fc6ff,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
      })
    );
    signalRing.position.z = 0.27;
    receiver.add(signalRing);

    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.59, 64, 42),
      new THREE.MeshPhysicalMaterial({
        color: 0x040a18,
        metalness: 0.6,
        roughness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 2.2,
      })
    );
    lens.scale.z = 0.36;
    lens.position.z = 0.22;
    receiver.add(lens);

    const iris = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 48),
      new THREE.MeshStandardMaterial({
        color: 0x9fc6ff,
        emissive: 0x3650ff,
        emissiveIntensity: 4.5,
        roughness: 0.2,
        metalness: 0.2,
        toneMapped: false,
      })
    );
    iris.position.z = 0.43;
    receiver.add(iris);

    const irisGlow = makeGlowSprite(0x9fc6ff, 1.25, 0.7);
    irisGlow.position.z = 0.48;
    receiver.add(irisGlow);

    const tickGroup = new THREE.Group();
    const tickMaterial = new THREE.MeshBasicMaterial({
      color: 0xd6e2f5,
      transparent: true,
      opacity: 0.46,
      toneMapped: false,
    });
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * TAU;
      const long = i % 4 === 0;
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(long ? 0.11 : 0.055, 0.008),
        tickMaterial
      );
      const radius = 1.26;
      tick.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.18);
      tick.rotation.z = angle;
      tickGroup.add(tick);
    }
    receiver.add(tickGroup);

    // Thin reticle arcs.
    const reticle = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.004, 6, 160),
      new THREE.MeshBasicMaterial({
        color: 0x95c3ff,
        transparent: true,
        opacity: 0.3,
        toneMapped: false,
      })
    );
    reticle.position.z = 0.02;
    sceneRoot.add(reticle);

    const reticleBroken = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(1.72, 0.0035, 5, 60, 0.36),
        new THREE.MeshBasicMaterial({
          color: 0xcdd9ec,
          transparent: true,
          opacity: 0.24,
          toneMapped: false,
        })
      );
      arc.rotation.z = i * (TAU / 4) + 0.2;
      reticleBroken.add(arc);
    }
    reticleBroken.position.z = -0.1;
    sceneRoot.add(reticleBroken);

    const receiverLabelSurface = makeCanvasSurface(512, 128, paintReceiverLabel);
    whenFontsReady(() => {
      receiverLabelSurface.draw(paintReceiverLabel);
    });

    const receiverLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.45),
      makeScreenMaterial(receiverLabelSurface.texture)
    );
    receiverLabel.position.set(0, -1.46, 0.5);
    sceneRoot.add(receiverLabel);

    /* ------------------------------------------------------------
       Phones
       ------------------------------------------------------------ */

    const phoneSpecs = [
      {
        position: [-3.2, 0.3, 0.38],
        rotation: [0.02, 0.18, 0.1],
        variant: 0,
        scale: 0.98,
      },
      {
        position: [3.18, 0.33, 0.3],
        rotation: [0.02, -0.18, -0.09],
        variant: 1,
        scale: 0.98,
      },
      {
        position: [-0.62, 2.06, -0.94],
        rotation: [-0.12, 0.04, 0.04],
        variant: 2,
        scale: 0.75,
      },
    ];

    const phones = [];
    const phoneSurfaces = [];
    const phoneBodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x070b16,
      metalness: 0.72,
      roughness: 0.26,
      envMapIntensity: 1.35,
    });
    const phoneRimMaterial = makeChrome(0xc9d6ea, 0.2);

    phoneSpecs.forEach((spec, index) => {
      const phone = new THREE.Group();
      phone.position.fromArray(spec.position);
      phone.rotation.set(...spec.rotation);
      phone.scale.setScalar(spec.scale);
      phone.userData.base = phone.position.clone();
      phone.userData.phase = index * 1.35;
      phone.userData.hover = 0;
      phone.userData.hoverTarget = 0;
      sceneRoot.add(phone);

      const body = new THREE.Mesh(
        roundedBox(0.94, 1.92, 0.1, 0.12, 4),
        phoneBodyMaterial
      );
      phone.add(body);

      const rim = new THREE.Mesh(
        roundedBox(0.99, 1.97, 0.06, 0.13, 4),
        phoneRimMaterial
      );
      rim.position.z = -0.035;
      phone.add(rim);

      const screenSurface = makeCanvasSurface(480, 860, (ctx, width, height) =>
        paintViewfinder(ctx, width, height, spec.variant)
      );
      phoneSurfaces.push({ surface: screenSurface, variant: spec.variant });
      whenFontsReady(() => {
        screenSurface.draw((ctx, width, height) =>
          paintViewfinder(ctx, width, height, spec.variant)
        );
      });

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 1.8),
        makeScreenMaterial(screenSurface.texture)
      );
      screen.position.z = 0.052;
      phone.add(screen);

      const notch = new THREE.Mesh(
        roundedBox(0.2, 0.045, 0.022, 0.02, 2),
        new THREE.MeshBasicMaterial({ color: 0x02040c, toneMapped: false })
      );
      notch.position.set(0, 0.825, 0.063);
      phone.add(notch);

      const phoneGlow = makeGlowSprite(0x9fc6ff, 2.2, 0.12);
      phoneGlow.position.z = -0.35;
      phone.add(phoneGlow);
      phone.userData.glow = phoneGlow;

      // Side button, kept subtle.
      const button = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.24, 0.04),
        phoneRimMaterial
      );
      button.position.set(0.49, 0.35, 0);
      phone.add(button);

      phones.push(phone);
    });

    /* ------------------------------------------------------------
       Beam paths
       ------------------------------------------------------------ */

    const beams = [];
    const nodeMaterials = new THREE.MeshBasicMaterial({
      color: 0x9fc6ff,
      transparent: true,
      opacity: 0.36,
      toneMapped: false,
    });

    phones.forEach((phone, index) => {
      const start = new THREE.Vector3(0, 0.08, 0.1);
      const phoneTarget = phone.userData.base.clone();
      const direction = phoneTarget.clone().sub(new THREE.Vector3(0, 0.08, 0));
      const phoneAngle = Math.atan2(direction.y, direction.x);

      const startPoint = new THREE.Vector3(
        Math.cos(phoneAngle) * 1.18,
        0.08 + Math.sin(phoneAngle) * 1.18,
        0.16
      );
      const inward = new THREE.Vector3(
        phoneTarget.x - Math.cos(phoneAngle) * 0.5,
        phoneTarget.y - Math.sin(phoneAngle) * 0.5,
        phoneTarget.z + 0.15
      );
      const control = startPoint
        .clone()
        .lerp(inward, 0.52)
        .add(
          new THREE.Vector3(
            -Math.sin(phoneAngle) * 0.34,
            Math.cos(phoneAngle) * 0.34,
            -0.22
          )
        );

      const curve = new THREE.QuadraticBezierCurve3(startPoint, control, inward);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 64, 0.006, 5, false),
        new THREE.MeshBasicMaterial({
          color: 0x9fc6ff,
          transparent: true,
          opacity: 0.28,
          toneMapped: false,
          depthWrite: false,
        })
      );
      sceneRoot.add(tube);

      const pulses = [];
      for (let i = 0; i < 2; i += 1) {
        const pulse = makeGlowSprite(0xd2e4ff, 0.19, 0.7);
        pulse.userData.offset = i * 0.5 + index * 0.17;
        sceneRoot.add(pulse);
        pulses.push(pulse);
      }

      beams.push({ curve, tube, pulses, index });
    });

    const dust = createDust(78, 9.2);
    dust.position.z = -1.3;
    stage.scene.add(dust);

    /* ------------------------------------------------------------
       Interaction
       ------------------------------------------------------------ */

    const status = document.querySelector("[data-scene-status]");
    const control = document.querySelector("[data-scene-action]");

    let pingAmount = 0;
    let hoverPhone = -1;
    let statusTimeout = null;

    const ping = () => {
      pingAmount = 1;

      if (status) {
        status.textContent = "PING / MEDIA LOCAL";
        if (statusTimeout) window.clearTimeout(statusTimeout);
        statusTimeout = window.setTimeout(() => {
          if (status) status.textContent = "3 FEEDS / LOCAL";
        }, 1300);
      }
    };

    if (control) {
      control.addEventListener("click", ping);
    }

    const setHover = (index) => {
      if (hoverPhone === index) return;
      hoverPhone = index;
      phones.forEach((phone, phoneIndex) => {
        phone.userData.hoverTarget = phoneIndex === index ? 1 : 0;
      });
      stage.setHovering(index >= 0);
    };

    stage.onTap(() => {
      if (stage.pointer.x > 1.5) return;
      const hits = stage.raycast(phones);
      if (hits.length > 0) ping();
    });

    stage.onResize(({ width, height }) => {
      const aspect = width / height;
      fitCamera(stage.camera, {
        width: 8.7,
        height: 5.6,
        aspect,
        padding: aspect < 1 ? 1.02 : 1.08,
        rise: 0.16,
        target: new THREE.Vector3(0, 0.22, 0),
      });

      if (aspect < 0.95) {
        sceneRoot.scale.setScalar(1.07);
      } else {
        sceneRoot.scale.setScalar(1);
      }
    });

    stage.onUpdate((delta, elapsed) => {
      const motion = prefersReducedMotion() ? 0.14 : 1;
      const time = elapsed * motion;

      pingAmount = damp(pingAmount, 0, 2.7, delta);

      sceneRoot.rotation.y =
        stage.drag.x * 0.48 + Math.sin(time * 0.18) * 0.014 + stage.pointer.x * 0.025;
      sceneRoot.rotation.x =
        stage.drag.y * 0.46 + Math.cos(time * 0.15) * 0.009 - stage.pointer.y * 0.01;

      receiver.rotation.z = time * 0.02;
      tickGroup.rotation.z = -time * 0.035;
      reticle.rotation.z = time * 0.018;
      reticleBroken.rotation.z = -time * 0.012;
      outerDots.rotation.z = time * 0.006;

      signalRing.material.opacity = 0.62 + Math.sin(time * 1.4) * 0.18 + pingAmount * 0.3;
      irisGlow.material.opacity = 0.5 + Math.sin(time * 1.7) * 0.12 + pingAmount * 0.35;
      iris.scale.setScalar(1 + Math.sin(time * 2.1) * 0.03 + pingAmount * 0.12);
      receiver.scale.setScalar(1 + pingAmount * 0.015);

      phones.forEach((phone, index) => {
        const hover = damp(phone.userData.hover, phone.userData.hoverTarget, 7, delta);
        phone.userData.hover = hover;

        phone.position.y =
          phone.userData.base.y + Math.sin(time * 0.62 + phone.userData.phase) * 0.04;
        phone.position.z = phone.userData.base.z + hover * 0.15;
        phone.rotation.z =
          phoneSpecs[index].rotation[2] + Math.sin(time * 0.32 + index) * 0.006;
        phone.scale.setScalar(
          phoneSpecs[index].scale * (1 + hover * 0.035 + pingAmount * 0.008)
        );
        if (phone.userData.glow) {
          phone.userData.glow.material.opacity = 0.09 + hover * 0.12;
        }
      });

      beams.forEach(({ curve, tube, pulses, index }) => {
        tube.material.opacity =
          0.23 + Math.sin(time * 1.1 + index) * 0.04 + pingAmount * 0.22;

        pulses.forEach((pulse, pulseIndex) => {
          const offset = pulse.userData.offset;
          let t = (time * 0.22 + offset + pulseIndex * 0.5) % 1;
          if (pingAmount > 0.15) {
            t = (time * (0.55 + pingAmount * 0.55) + offset + pulseIndex * 0.5) % 1;
          }
          const point = curve.getPointAt(t);
          pulse.position.copy(point);
          pulse.material.opacity =
            (0.22 + pingAmount * 0.62) *
            Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
        });
      });

      receiverLabel.rotation.y = Math.sin(time * 0.24) * 0.04;
      receiverLabel.position.y = -1.46 + Math.sin(time * 0.44) * 0.02;

      dust.rotation.z = time * 0.007;

      if (!stage.interaction.isDown) {
        const inside =
          stage.pointer.x > -1.15 &&
          stage.pointer.x < 1.15 &&
          stage.pointer.y > -1.15 &&
          stage.pointer.y < 1.15;

        if (!inside) {
          setHover(-1);
        } else {
          const hits = stage.raycast(phones);
          if (hits.length > 0) {
            let node = hits[0].object;
            while (node && !phones.includes(node)) node = node.parent;
            setHover(node ? phones.indexOf(node) : -1);
          } else {
            setHover(-1);
          }
        }
      }
    });

    stage.start();
  }
}
