import {
  THREE,
  TAU,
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
import { paintRecordLabel, paintTrackCard } from "./textures.js?v=20261127-theme";

const canvas = document.querySelector("[data-station-scene]");

if (canvas) {
  const stage = createStage(canvas, {
    fov: 32,
    camera: [0, 0.2, 9],
    target: [0, 0.15, 0],
    accent: 0x58eaff,
    exposure: 1.08,
    maxDragX: 0.46,
    maxDragY: 0.2,
  });

  if (stage) {
    const sceneRoot = new THREE.Group();
    stage.root.add(sceneRoot);

    const glow = makeGlowSprite(0x58eaff, 8.2, 0.09);
    glow.position.set(-0.4, 0.5, -2.3);
    stage.scene.add(glow);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(3.55, 0.003, 6, 180),
      new THREE.MeshBasicMaterial({
        color: 0xd3e0f4,
        transparent: true,
        opacity: 0.12,
        toneMapped: false,
      })
    );
    halo.position.z = -1.5;
    sceneRoot.add(halo);

    const smallHalo = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.0015, 5, 180),
      new THREE.MeshBasicMaterial({
        color: 0x8f7cff,
        transparent: true,
        opacity: 0.08,
        toneMapped: false,
      })
    );
    smallHalo.position.z = -1.8;
    smallHalo.rotation.z = 0.25;
    sceneRoot.add(smallHalo);

    const horizontalLines = new THREE.Group();
    const lineMaterial = new THREE.MeshBasicMaterial({
      color: 0xd7e6ff,
      transparent: true,
      opacity: 0.045,
      toneMapped: false,
    });
    for (let i = 0; i < 4; i += 1) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.008), lineMaterial);
      line.position.set(0, -2.3 + i * 0.22, -1.2);
      horizontalLines.add(line);
    }
    sceneRoot.add(horizontalLines);

    /* ------------------------------------------------------------
       Records
       ------------------------------------------------------------ */

    const vinylMaterial = new THREE.MeshPhongMaterial({
      color: 0x05070f,
      specular: 0x2a354d,
      shininess: 28,
    });
    const grooveMaterial = new THREE.MeshStandardMaterial({
      color: 0x74829b,
      metalness: 0.86,
      roughness: 0.36,
      transparent: true,
      opacity: 0.5,
    });
    const labelSurface = makeCanvasSurface(640, 640, (ctx, width, height) =>
      paintRecordLabel(ctx, width, height)
    );
    whenFontsReady(() => {
      labelSurface.draw((ctx, width, height) => paintRecordLabel(ctx, width, height));
    });

    const makeRecord = (radius, labelSize) => {
      const record = new THREE.Group();

      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.07, 128),
        vinylMaterial
      );
      disc.rotation.x = Math.PI / 2;
      record.add(disc);

      const outerRim = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.995, 0.0045, 6, 160),
        grooveMaterial
      );
      outerRim.position.z = 0.04;
      record.add(outerRim);

      const grooveCount = Math.round(14 * (radius / 1.75));
      for (let i = 0; i < grooveCount; i += 1) {
        const grooveRadius =
          radius * 0.44 + (i / grooveCount) * radius * 0.52;
        const groove = new THREE.Mesh(
          new THREE.TorusGeometry(grooveRadius, 0.0022, 5, 140),
          grooveMaterial
        );
        groove.position.z = 0.041;
        record.add(groove);
      }

      const label = new THREE.Mesh(
        new THREE.CircleGeometry(labelSize, 72),
        makeScreenMaterial(labelSurface.texture)
      );
      label.position.z = 0.043;
      record.add(label);

      const labelRim = new THREE.Mesh(
        new THREE.TorusGeometry(labelSize, 0.0045, 6, 100),
        makeChrome(0xc8d5e8, 0.28)
      );
      labelRim.position.z = 0.044;
      record.add(labelRim);

      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.22, 20),
        makeChrome(0xe6eefc, 0.1)
      );
      spindle.rotation.x = Math.PI / 2;
      spindle.position.z = 0.13;
      record.add(spindle);

      return record;
    };

    const mainRecord = makeRecord(1.72, 0.46);
    mainRecord.position.set(-0.82, 0.36, 0.08);
    mainRecord.rotation.set(-0.05, 0.03, 0.045);
    sceneRoot.add(mainRecord);

    const secondRecord = makeRecord(1.0, 0.25);
    secondRecord.position.set(2.23, 1.18, -0.96);
    secondRecord.rotation.set(-0.28, 0.22, -0.17);
    secondRecord.scale.setScalar(0.84);
    sceneRoot.add(secondRecord);

    /* ------------------------------------------------------------
       Tonearm
       ------------------------------------------------------------ */

    const armMaterial = makeChrome(0xd3deef, 0.12);
    const tonearm = new THREE.Group();
    tonearm.position.set(1.38, -1.34, 0.58);
    tonearm.rotation.z = -0.18;
    sceneRoot.add(tonearm);

    const armPivot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.19, 0.25, 40),
      makeDarkMetal(0x0d1222, 0.34)
    );
    armPivot.rotation.x = Math.PI / 2;
    tonearm.add(armPivot);

    const armPivotCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.08, 28),
      armMaterial
    );
    armPivotCap.rotation.x = Math.PI / 2;
    armPivotCap.position.z = 0.16;
    tonearm.add(armPivotCap);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.23),
      new THREE.Vector3(-0.3, 0.33, 0.32),
      new THREE.Vector3(-0.78, 0.67, 0.37),
      new THREE.Vector3(-1.17, 0.73, 0.41),
      new THREE.Vector3(-1.33, 0.71, 0.43),
    ]);
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 64, 0.018, 8, false),
      armMaterial
    );
    tonearm.add(arm);

    const headshell = new THREE.Mesh(
      roundedBox(0.2, 0.1, 0.1, 0.025, 2),
      makeMatte(0x090d1a, 0.5)
    );
    headshell.position.set(-1.36, 0.66, 0.44);
    headshell.rotation.z = 0.2;
    tonearm.add(headshell);

    const stylus = new THREE.Mesh(
      new THREE.ConeGeometry(0.015, 0.09, 10),
      makeChrome(0xe4edf9, 0.12)
    );
    stylus.position.set(-1.3, 0.57, 0.44);
    stylus.rotation.z = Math.PI;
    tonearm.add(stylus);

    const counterweight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.13, 24),
      makeDarkMetal(0x18203a, 0.36)
    );
    counterweight.rotation.x = Math.PI / 2;
    counterweight.position.set(0.12, -0.08, 0.32);
    tonearm.add(counterweight);

    const armGlow = makeGlowSprite(0x58eaff, 0.47, 0.16);
    armGlow.position.set(-1.32, 0.69, 0.42);
    tonearm.add(armGlow);

    /* ------------------------------------------------------------
       Waveform ring
       ------------------------------------------------------------ */

    const waveform = new THREE.Group();
    waveform.position.set(-0.82, 0.36, -0.18);
    sceneRoot.add(waveform);

    const barCount = 76;
    const barGeometry = new THREE.BoxGeometry(0.018, 0.26, 0.018);
    const barMaterialAccent = new THREE.MeshBasicMaterial({
      color: 0x58eaff,
      transparent: true,
      opacity: 0.64,
      toneMapped: false,
    });
    const barMaterialMuted = new THREE.MeshBasicMaterial({
      color: 0xc4d4ea,
      transparent: true,
      opacity: 0.2,
      toneMapped: false,
    });
    const bars = [];

    for (let i = 0; i < barCount; i += 1) {
      const angle = (i / barCount) * TAU;
      const accent = i % 6 === 0 || i === 11 || i === 12;
      const bar = new THREE.Mesh(
        barGeometry,
        accent ? barMaterialAccent : barMaterialMuted
      );
      const radius = 2.06;
      bar.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      bar.rotation.z = angle - Math.PI / 2;
      bar.userData.base = 0.28 + Math.random() * 1.3;
      bar.userData.phase = i * 0.46;
      bars.push(bar);
      waveform.add(bar);
    }

    const waveformRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.37, 0.0017, 5, 180),
      new THREE.MeshBasicMaterial({
        color: 0x58eaff,
        transparent: true,
        opacity: 0.14,
        toneMapped: false,
      })
    );
    waveformRing.position.z = -0.01;
    waveform.add(waveformRing);

    /* ------------------------------------------------------------
       Track card
       ------------------------------------------------------------ */

    const trackCardSurface = makeCanvasSurface(768, 384, (ctx, width, height) =>
      paintTrackCard(ctx, width, height)
    );
    whenFontsReady(() => {
      trackCardSurface.draw((ctx, width, height) =>
        paintTrackCard(ctx, width, height)
      );
    });

    const trackCard = new THREE.Group();
    trackCard.position.set(2.85, -0.35, 1.38);
    trackCard.rotation.set(0.03, -0.13, 0.02);
    sceneRoot.add(trackCard);

    const cardFrame = new THREE.Mesh(
      roundedBox(2.45, 1.27, 0.07, 0.07, 4),
      makeDarkMetal(0x080d1c, 0.35)
    );
    trackCard.add(cardFrame);

    const cardRim = new THREE.Mesh(
      roundedBox(2.49, 1.31, 0.035, 0.08, 4),
      makeChrome(0x94a2b8, 0.3)
    );
    cardRim.position.z = -0.025;
    trackCard.add(cardRim);

    const cardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 1.15),
      makeScreenMaterial(trackCardSurface.texture)
    );
    cardFace.position.z = 0.042;
    trackCard.add(cardFace);

    const cardGlow = makeGlowSprite(0x58eaff, 1.7, 0.15);
    cardGlow.position.set(0, 0, -0.3);
    trackCard.add(cardGlow);

    // A couple of chrome controls below the card, for depth.
    const controlDeck = new THREE.Group();
    controlDeck.position.set(2.1, -2.13, 0.15);
    sceneRoot.add(controlDeck);
    const controlBase = new THREE.Mesh(
      roundedBox(1.72, 0.22, 0.3, 0.06, 3),
      makeDarkMetal(0x070a16, 0.36)
    );
    controlDeck.add(controlBase);
    const knobMaterial = makeChrome(0xd3deef, 0.17);
    [-0.46, 0.07, 0.56].forEach((x, index) => {
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075 - index * 0.008, 0.075 - index * 0.008, 0.05, 28),
        knobMaterial
      );
      knob.rotation.x = Math.PI / 2;
      knob.position.set(x, 0.01, 0.16);
      controlDeck.add(knob);
    });

    const dust = createDust(70, 8.6);
    dust.position.z = -1.2;
    stage.scene.add(dust);

    /* ------------------------------------------------------------
       Interaction
       ------------------------------------------------------------ */

    const status = document.querySelector("[data-scene-status]");
    const control = document.querySelector("[data-scene-action]");
    const controlLabel = control ? control.querySelector("[data-action-label]") : null;

    let playing = true;
    let spinSpeed = 0.5;
    let secondSpeed = 0.2;
    let energy = 1;
    let hoverDisc = false;
    let hoverCheckElapsed = 0;

    const updateControl = () => {
      if (status) {
        status.textContent = playing ? "DECK A / PLAYING" : "DECK A / PAUSED";
      }

      if (controlLabel) {
        controlLabel.textContent = playing ? "Pause platters" : "Spin platters";
        control.setAttribute(
          "aria-label",
          playing ? "Pause the turntable platters" : "Spin the turntable platters"
        );
      }
    };

    const togglePlayback = () => {
      playing = !playing;
      updateControl();
    };

    updateControl();

    if (control) {
      control.addEventListener("click", togglePlayback);
    }

    const setHover = (value) => {
      if (hoverDisc === value) return;
      hoverDisc = value;
      stage.setHovering(value);
    };

    stage.onTap(() => {
      if (stage.pointer.x > 1.5) return;
      const hits = stage.raycast([mainRecord, secondRecord]);
      if (hits.length > 0) togglePlayback();
    });

    stage.onResize(({ width, height }) => {
      const aspect = width / height;
      fitCamera(stage.camera, {
        width: 8.35,
        height: 5.4,
        aspect,
        padding: aspect < 1 ? 1.04 : 1.1,
        rise: 0.1,
        target: new THREE.Vector3(0, 0.08, 0),
      });

      if (aspect < 0.95) {
        sceneRoot.scale.setScalar(1.08);
      } else {
        sceneRoot.scale.setScalar(1);
      }
    });

    stage.onUpdate((delta, elapsed) => {
      const motion = prefersReducedMotion() ? 0.12 : 1;
      const time = elapsed * motion;

      const targetEnergy = playing ? 1 : 0.18;
      energy = damp(energy, targetEnergy, 2.2, delta);
      spinSpeed = damp(spinSpeed, playing ? 0.52 : 0, 1.37, delta);
      secondSpeed = damp(secondSpeed, playing ? 0.22 : 0, 1.12, delta);

      mainRecord.rotation.z += delta * spinSpeed * (prefersReducedMotion() ? 0.35 : 1);
      secondRecord.rotation.z -= delta * secondSpeed * (prefersReducedMotion() ? 0.35 : 1);

      sceneRoot.rotation.y =
        stage.drag.x * 0.5 + Math.sin(time * 0.2) * 0.018 + stage.pointer.x * 0.028;
      sceneRoot.rotation.x =
        stage.drag.y * 0.48 + Math.cos(time * 0.16) * 0.012 - stage.pointer.y * 0.012;

      waveform.rotation.z = time * 0.05 * (0.3 + energy);
      bars.forEach((bar, index) => {
        const wave =
          Math.sin(time * 1.9 + bar.userData.phase) * 0.22 +
          Math.sin(time * 0.7 + index * 0.32) * 0.12;
        const scale = Math.max(0.12, bar.userData.base * (0.35 + energy * (0.6 + wave)));
        bar.scale.y = scale;
      });

      tonearm.rotation.z = -0.18 + Math.sin(time * 0.22) * 0.008;
      armGlow.material.opacity = 0.12 + energy * 0.12;
      waveformRing.rotation.z = time * 0.025;

      trackCard.position.y = -0.35 + Math.sin(time * 0.55 + 0.7) * 0.045;
      trackCard.rotation.z = 0.02 + Math.sin(time * 0.37) * 0.006;
      cardGlow.material.opacity = 0.12 + Math.sin(time * 0.7) * 0.02;

      controlDeck.rotation.z = Math.sin(time * 0.32) * 0.007;
      dust.rotation.z = time * 0.008;

      hoverCheckElapsed += delta;
      if (hoverCheckElapsed > 0.09 && !stage.interaction.isDown) {
        hoverCheckElapsed = 0;
        const inside =
          stage.pointer.x > -1.2 &&
          stage.pointer.x < 1.2 &&
          stage.pointer.y > -1.2 &&
          stage.pointer.y < 1.2;

        if (!inside) {
          setHover(false);
        } else {
          const hits = stage.raycast([mainRecord, secondRecord]);
          setHover(hits.length > 0);
        }
      }
    });

    stage.start();
  }
}
