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
  clamp,
  damp,
} from "./stage.js?v=20261207-spell";
import {
  paintBroadcast,
  paintPhotoTile,
  paintSpreadsheet,
  paintRecordLabel,
  paintSpellCard,
} from "./textures.js?v=20261207-spell";

const canvas = document.querySelector("[data-home-scene]");

if (canvas) {
  const stage = createStage(canvas, {
    fov: 35,
    camera: [0, 0.35, 10.6],
    target: [0, 0, 0],
    accent: 0x5ee7ff,
    maxDragX: 0.62,
    maxDragY: 0.3,
  });

  if (stage) {
    const refreshers = [];
    const tokens = [];

    const refreshScreen = (surface, painter) => {
      refreshers.push(() => surface.draw(painter));
    };

    /* ------------------------------------------------------------
       OBS Control Toolkit form
       ------------------------------------------------------------ */

    function buildObs() {
      const group = new THREE.Group();
      const glow = makeGlowSprite(0x7a9cff, 2.8, 0.15);
      glow.position.set(0.15, -0.05, -0.55);
      group.add(glow);

      const frame = new THREE.Mesh(
        roundedBox(1.86, 1.17, 0.12, 0.07, 4),
        makeDarkMetal(0x080c20, 0.35)
      );
      group.add(frame);

      const chromeRim = new THREE.Mesh(
        roundedBox(1.94, 1.25, 0.055, 0.09, 4),
        makeChrome(0xccd8ed, 0.24)
      );
      chromeRim.position.z = -0.045;
      group.add(chromeRim);

      const screenSurface = makeCanvasSurface(1024, 576, (ctx, width, height) => {
        paintBroadcast(ctx, width, height, 1);
      });
      refreshScreen(screenSurface, (ctx, width, height) =>
        paintBroadcast(ctx, width, height, 1)
      );

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.72, 0.968),
        makeScreenMaterial(screenSurface.texture)
      );
      screen.position.set(0, 0.035, 0.064);
      group.add(screen);

      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.76, 0.99),
        new THREE.MeshPhysicalMaterial({
          color: 0x0a1027,
          metalness: 0.1,
          roughness: 0.1,
          transparent: true,
          opacity: 0.1,
          clearcoat: 1,
          depthWrite: false,
        })
      );
      glass.position.set(0, 0.035, 0.07);
      group.add(glass);

      const keyGroup = new THREE.Group();
      const keyMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a2340,
        metalness: 0.6,
        roughness: 0.28,
      });
      const accentKeyMaterial = new THREE.MeshStandardMaterial({
        color: 0x7a9cff,
        metalness: 0.25,
        roughness: 0.38,
        emissive: 0x1c2f65,
        emissiveIntensity: 0.7,
      });

      [-0.42, -0.12, 0.18, 0.48].forEach((x, index) => {
        const key = new THREE.Mesh(
          new THREE.CylinderGeometry(0.057, 0.057, 0.03, 28),
          index === 0 ? accentKeyMaterial : keyMaterial
        );
        key.rotation.x = Math.PI / 2;
        key.position.set(x, -0.71, 0.07);
        keyGroup.add(key);
      });

      const tray = new THREE.Mesh(
        roundedBox(1.14, 0.17, 0.06, 0.04, 3),
        makeChrome(0xaebbd2, 0.36)
      );
      tray.position.set(0.03, -0.71, -0.02);
      keyGroup.add(tray);
      group.add(keyGroup);

      const cornerLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.012, 0.012),
        new THREE.MeshBasicMaterial({ color: 0x5ee7ff, toneMapped: false })
      );
      cornerLight.position.set(-0.78, 0.535, 0.078);
      group.add(cornerLight);

      group.rotation.set(-0.04, 0.21, -0.025);

      return {
        group,
        glow,
        refreshers: [() => screenSurface.draw((ctx, width, height) => paintBroadcast(ctx, width, height, 1))],
      };
    }

    /* ------------------------------------------------------------
       Station Pilot form
       ------------------------------------------------------------ */

    function buildPilot() {
      const group = new THREE.Group();
      const glow = makeGlowSprite(0x58eaff, 2.55, 0.11);
      glow.position.set(0, 0, -0.7);
      group.add(glow);

      const vinylMaterial = new THREE.MeshStandardMaterial({
        color: 0x060912,
        metalness: 0.38,
        roughness: 0.37,
        envMapIntensity: 1.3,
      });
      const grooveMaterial = new THREE.MeshStandardMaterial({
        color: 0x75829a,
        metalness: 1,
        roughness: 0.27,
        transparent: true,
        opacity: 0.62,
      });
      const labelSurface = makeCanvasSurface(512, 512, (ctx, width, height) =>
        paintRecordLabel(ctx, width, height)
      );
      refreshers.push(() =>
        labelSurface.draw((ctx, width, height) => paintRecordLabel(ctx, width, height))
      );

      const mainDisc = new THREE.Group();
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 0.055, 96),
        vinylMaterial
      );
      disc.rotation.x = Math.PI / 2;
      mainDisc.add(disc);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.876, 0.004, 6, 128),
        grooveMaterial
      );
      rim.position.z = 0.032;
      mainDisc.add(rim);

      for (let i = 0; i < 7; i += 1) {
        const radius = 0.39 + i * 0.071;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.0023, 5, 100),
          grooveMaterial
        );
        ring.position.z = 0.032;
        mainDisc.add(ring);
      }

      const label = new THREE.Mesh(
        new THREE.CircleGeometry(0.28, 64),
        new THREE.MeshBasicMaterial({
          map: labelSurface.texture,
          toneMapped: false,
        })
      );
      label.position.z = 0.034;
      mainDisc.add(label);

      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.19, 18),
        makeChrome(0xe6eefc, 0.12)
      );
      spindle.rotation.x = Math.PI / 2;
      spindle.position.z = 0.11;
      mainDisc.add(spindle);

      // Tonearm.
      const armMaterial = makeChrome(0xcbd6e8, 0.15);
      const pivot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.115, 0.18, 32),
        makeDarkMetal(0x11172b, 0.35)
      );
      pivot.rotation.x = Math.PI / 2;
      pivot.position.set(1.02, -0.31, 0.06);
      mainDisc.add(pivot);

      const pivotTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.05, 24),
        armMaterial
      );
      pivotTop.rotation.x = Math.PI / 2;
      pivotTop.position.set(1.02, -0.31, 0.16);
      mainDisc.add(pivotTop);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.01, -0.28, 0.22),
        new THREE.Vector3(0.84, 0.16, 0.27),
        new THREE.Vector3(0.48, 0.51, 0.3),
        new THREE.Vector3(0.1, 0.45, 0.33),
        new THREE.Vector3(-0.1, 0.31, 0.35),
      ]);
      const arm = new THREE.Mesh(
        new THREE.TubeGeometry(armCurve, 64, 0.012, 7, false),
        armMaterial
      );
      mainDisc.add(arm);

      const headshell = new THREE.Mesh(
        roundedBox(0.12, 0.065, 0.07, 0.02, 2),
        makeMatte(0x0a0e1b, 0.48)
      );
      headshell.position.set(-0.14, 0.285, 0.35);
      headshell.rotation.z = 0.4;
      mainDisc.add(headshell);

      const stylus = new THREE.Mesh(
        new THREE.ConeGeometry(0.012, 0.06, 8),
        makeChrome(0xdfe8f5, 0.14)
      );
      stylus.position.set(-0.2, 0.22, 0.35);
      stylus.rotation.z = Math.PI;
      mainDisc.add(stylus);

      mainDisc.rotation.set(-0.08, -0.07, -0.035);

      // Radial waveform, restrained so the record remains the hero.
      const waveform = new THREE.Group();
      const barCount = 52;
      const barGeometry = new THREE.BoxGeometry(0.011, 0.16, 0.011);
      const barMaterials = [
        new THREE.MeshBasicMaterial({
          color: 0x58eaff,
          transparent: true,
          opacity: 0.72,
          toneMapped: false,
        }),
        new THREE.MeshBasicMaterial({
          color: 0xc9d8f5,
          transparent: true,
          opacity: 0.22,
          toneMapped: false,
        }),
      ];
      const bars = [];

      for (let i = 0; i < barCount; i += 1) {
        const angle = (i / barCount) * TAU;
        const radius = 1.02;
        const mesh = new THREE.Mesh(
          barGeometry,
          i % 7 === 0 ? barMaterials[0] : barMaterials[1]
        );
        mesh.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          -0.07
        );
        mesh.rotation.z = angle - Math.PI / 2;
        mesh.userData.baseScale = 0.35 + Math.random() * 0.85;
        bars.push(mesh);
        waveform.add(mesh);
      }

      group.add(mainDisc, waveform);
      group.rotation.set(0.02, -0.16, 0.02);

      return {
        group,
        glow,
        mainDisc,
        waveform,
        bars,
        refreshers: [],
      };
    }

    /* ------------------------------------------------------------
       IMAGELOCAL form
       ------------------------------------------------------------ */

    function buildExcel() {
      const group = new THREE.Group();
      const glow = makeGlowSprite(0xb5a0ff, 2.35, 0.095);
      glow.position.set(0.1, 0, -0.6);
      group.add(glow);

      const paper = makeCanvasSurface(1120, 760, (ctx, width, height) =>
        paintSpreadsheet(ctx, width, height)
      );
      refreshers.push(() =>
        paper.draw((ctx, width, height) => paintSpreadsheet(ctx, width, height))
      );

      const board = new THREE.Mesh(
        roundedBox(1.76, 1.25, 0.075, 0.06, 4),
        new THREE.MeshStandardMaterial({
          color: 0xe4e9f4,
          metalness: 0.06,
          roughness: 0.68,
        })
      );
      group.add(board);

      const paperFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.65, 1.12),
        new THREE.MeshBasicMaterial({ map: paper.texture, toneMapped: false })
      );
      paperFace.position.z = 0.041;
      group.add(paperFace);

      const chromeEdge = new THREE.Mesh(
        roundedBox(1.8, 1.29, 0.025, 0.07, 4),
        makeChrome(0xb7c3d8, 0.27)
      );
      chromeEdge.position.z = -0.045;
      group.add(chromeEdge);

      const photoSpecs = [
        { x: -0.42, y: 0.28, z: 0.14, variant: 0, rot: -0.08 },
        { x: 0.3, y: 0.19, z: 0.2, variant: 1, rot: 0.09 },
        { x: 0.2, y: -0.3, z: 0.3, variant: 2, rot: -0.04 },
      ];

      const cards = [];

      photoSpecs.forEach((spec) => {
        const surface = makeCanvasSurface(360, 250, (ctx, width, height) =>
          paintPhotoTile(ctx, width, height, spec.variant)
        );
        refreshers.push(() =>
          surface.draw((ctx, width, height) =>
            paintPhotoTile(ctx, width, height, spec.variant)
          )
        );
        const card = new THREE.Group();
        const frame = new THREE.Mesh(
          roundedBox(0.53, 0.39, 0.024, 0.022, 2),
          new THREE.MeshStandardMaterial({
            color: 0xe9eef9,
            metalness: 0.08,
            roughness: 0.48,
            envMapIntensity: 1,
          })
        );
        card.add(frame);

        const photo = new THREE.Mesh(
          new THREE.PlaneGeometry(0.485, 0.345),
          new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false })
        );
        photo.position.z = 0.0145;
        card.add(photo);

        const topGlow = new THREE.Mesh(
          new THREE.BoxGeometry(0.37, 0.008, 0.012),
          new THREE.MeshBasicMaterial({
            color: 0xb5a0ff,
            transparent: true,
            opacity: 0.7,
            toneMapped: false,
          })
        );
        topGlow.position.set(0, 0.17, 0.025);
        card.add(topGlow);

        card.position.set(spec.x, spec.y, spec.z);
        card.rotation.z = spec.rot;
        card.userData.basePosition = card.position.clone();
        card.userData.phase = spec.variant * 1.3;
        group.add(card);
        cards.push(card);
      });

      // A small chrome cell marker resting on the sheet.
      const marker = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 0.22),
        new THREE.MeshBasicMaterial({
          color: 0xb5a0ff,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          toneMapped: false,
        })
      );
      marker.position.set(-0.42, 0.28, 0.075);
      group.add(marker);

      group.rotation.set(-0.16, -0.24, 0.018);
      group.scale.setScalar(0.92);

      return {
        group,
        glow,
        cards,
        refreshers: [],
      };
    }

    /* ------------------------------------------------------------
       SpellNumber form
       ------------------------------------------------------------ */

    function buildSpell() {
      const group = new THREE.Group();
      const glow = makeGlowSprite(0xc08bff, 2.45, 0.14);
      glow.position.set(0, 0, -0.55);
      group.add(glow);

      const backPlate = new THREE.Mesh(
        roundedBox(1.76, 1.16, 0.035, 0.06, 3),
        makeMatte(0x0b0820, 0.56)
      );
      backPlate.position.set(-0.08, 0.06, -0.07);
      backPlate.rotation.z = 0.04;
      group.add(backPlate);

      const chromeEdge = new THREE.Mesh(
        roundedBox(1.84, 1.24, 0.05, 0.08, 3),
        makeChrome(0xcfc0ea, 0.28)
      );
      chromeEdge.position.z = -0.045;
      group.add(chromeEdge);

      const surface = makeCanvasSurface(1024, 640, (ctx, width, height) =>
        paintSpellCard(ctx, width, height)
      );
      refreshers.push(() =>
        surface.draw((ctx, width, height) => paintSpellCard(ctx, width, height))
      );

      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(1.64, 1.025),
        makeScreenMaterial(surface.texture)
      );
      face.position.z = 0.055;
      group.add(face);

      // A small struck coin makes the cents part legible at index scale.
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.045, 40),
        makeChrome(0xddcdf7, 0.18)
      );
      coin.rotation.set(Math.PI / 2, 0, 0.28);
      coin.position.set(0.78, 0.52, 0.2);
      group.add(coin);

      const coinInner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.05, 40),
        makeMatte(0x2b1853, 0.42)
      );
      coinInner.rotation.set(Math.PI / 2, 0, 0.28);
      coinInner.position.set(0.78, 0.52, 0.215);
      group.add(coinInner);

      const coinMark = new THREE.Mesh(
        new THREE.TorusGeometry(0.058, 0.008, 8, 36),
        new THREE.MeshBasicMaterial({
          color: 0xc08bff,
          transparent: true,
          opacity: 0.92,
          toneMapped: false,
        })
      );
      coinMark.rotation.z = 0.28;
      coinMark.position.set(0.78, 0.52, 0.245);
      group.add(coinMark);

      group.scale.setScalar(0.92);
      group.rotation.set(-0.03, 0.16, 0.018);

      return {
        group,
        glow,
        refreshers: [
          () =>
            surface.draw((ctx, width, height) =>
              paintSpellCard(ctx, width, height)
            ),
        ],
      };
    }

    /* ------------------------------------------------------------
       LAN Lens form
       ------------------------------------------------------------ */

    function buildLan() {
      const group = new THREE.Group();
      const glow = makeGlowSprite(0x9fc6ff, 2.9, 0.15);
      glow.position.set(0, 0, -0.55);
      group.add(glow);

      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.48, 0.16, 80),
        makeDarkMetal(0x070b16, 0.2)
      );
      barrel.rotation.x = Math.PI / 2;
      group.add(barrel);

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.04, 18, 120),
        makeChrome(0xd4dfef, 0.14)
      );
      group.add(outerRing);

      const middleRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.013, 12, 96),
        makeChrome(0x8997b3, 0.24)
      );
      middleRing.position.z = 0.05;
      group.add(middleRing);

      const signalRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.365, 0.006, 8, 100),
        new THREE.MeshBasicMaterial({
          color: 0x8bd4ff,
          transparent: true,
          opacity: 0.9,
          toneMapped: false,
        })
      );
      signalRing.position.z = 0.09;
      group.add(signalRing);

      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 48, 32),
        new THREE.MeshPhysicalMaterial({
          color: 0x040a18,
          metalness: 0.65,
          roughness: 0.08,
          clearcoat: 1,
          clearcoatRoughness: 0.12,
          envMapIntensity: 2,
        })
      );
      lens.scale.z = 0.45;
      lens.position.z = 0.05;
      group.add(lens);

      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 24, 18),
        new THREE.MeshStandardMaterial({
          color: 0x9fc6ff,
          emissive: 0x3b57ff,
          emissiveIntensity: 4,
          roughness: 0.2,
          metalness: 0.2,
          toneMapped: false,
        })
      );
      center.position.z = 0.16;
      group.add(center);

      const centerGlow = makeGlowSprite(0x9fc6ff, 0.82, 0.8);
      centerGlow.position.z = 0.18;
      group.add(centerGlow);

      const nodes = [];
      const nodeAngles = [0.72, 2.58, 4.62];
      const lineMaterial = new THREE.LineBasicMaterial({
        color: 0x8bb8ff,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        toneMapped: false,
      });
      const nodeGeometry = new THREE.SphereGeometry(0.052, 20, 16);
      const nodeMaterial = makeChrome(0xd8e3f5, 0.18);

      nodeAngles.forEach((angle, index) => {
        const radius = 0.98;
        const node = new THREE.Group();
        const dot = new THREE.Mesh(nodeGeometry, nodeMaterial);
        node.add(dot);

        const halo = makeGlowSprite(0x9fc6ff, 0.37, 0.38);
        node.add(halo);

        const points = [
          new THREE.Vector3(
            Math.cos(angle) * 0.56,
            Math.sin(angle) * 0.56,
            0.045
          ),
          new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            index === 1 ? -0.14 : 0.1
          ),
        ];
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
        group.add(new THREE.Line(lineGeometry, lineMaterial));

        node.position.copy(points[1]);
        nodes.push({ node, halo, baseY: node.position.y, phase: index });
        group.add(node);
      });

      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(1.16, 0.0025, 6, 140),
        new THREE.MeshBasicMaterial({
          color: 0xd6e2f7,
          transparent: true,
          opacity: 0.16,
          toneMapped: false,
        })
      );
      orbit.rotation.z = 0.2;
      group.add(orbit);
      group.rotation.set(-0.06, -0.16, -0.08);

      return {
        group,
        glow,
        nodes,
        centerGlow,
        signalRing,
      };
    }

    /* ------------------------------------------------------------
       Scene composition
       ------------------------------------------------------------ */

    const definitions = [
      {
        key: "obs",
        title: "OBS Control Toolkit",
        url: "obs-controls-toolkit.html",
        position: [-2.25, 1.3, 0.18],
        phase: 0.2,
        builder: buildObs,
      },
      {
        key: "pilot",
        title: "Station Pilot",
        url: "station-pilot.html",
        position: [-1.78, -1.16, 0.42],
        phase: 1.9,
        builder: buildPilot,
      },
      {
        key: "excel",
        title: "IMAGELOCAL for Excel",
        url: "IMAGELOCAL-Excel-Addin.html",
        position: [2.02, 1.25, -0.08],
        phase: 3.1,
        builder: buildExcel,
      },
      {
        key: "spell",
        title: "SpellNumber for Excel",
        url: "spellnumber-excel-add-in.html",
        position: [0, 1.76, 0.24],
        phase: 5.8,
        builder: buildSpell,
      },
      {
        key: "lan",
        title: "LAN Lens",
        url: "lan-lens.html",
        position: [1.86, -1.2, 0.3],
        phase: 4.4,
        builder: buildLan,
      },
    ];

    definitions.forEach((definition, index) => {
      const built = definition.builder();
      const token = new THREE.Group();
      token.add(built.group);
      token.position.fromArray(definition.position);
      token.userData.projectKey = definition.key;
      token.userData.tokenIndex = index;
      token.userData.baseY = definition.position[1];
      token.userData.phase = definition.phase;
      token.userData.glow = built.glow;
      token.userData.baseGlow = built.glow.material.opacity;
      token.userData.hover = 0;
      stage.root.add(token);

      tokens.push({
        ...definition,
        ...built,
        token,
        index,
        hoverTarget: 0,
        hoverValue: 0,
      });
    });

    const tokenRoots = tokens.map((token) => token.token);

    // A restrained central marker.
    const core = new THREE.Group();
    const coreOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0xe2ebf9,
        metalness: 1,
        roughness: 0.1,
        envMapIntensity: 1.8,
      })
    );
    core.add(coreOrb);

    const coreRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.0028, 5, 84),
      new THREE.MeshBasicMaterial({
        color: 0xd2ddf0,
        transparent: true,
        opacity: 0.26,
        toneMapped: false,
      })
    );
    coreRingA.rotation.set(0.82, 0.32, 0);
    core.add(coreRingA);

    const coreRingB = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.0018, 5, 84),
      new THREE.MeshBasicMaterial({
        color: 0x8f7cff,
        transparent: true,
        opacity: 0.22,
        toneMapped: false,
      })
    );
    coreRingB.rotation.set(1.2, -0.4, 0.5);
    core.add(coreRingB);

    const coreGlow = makeGlowSprite(0x5ee7ff, 1.15, 0.27);
    core.add(coreGlow);
    core.position.set(0, 0.02, -0.35);
    stage.root.add(core);

    // A barely-there elliptical orbit helps hold the composition together.
    const orbitPoints = [];
    for (let i = 0; i <= 140; i += 1) {
      const angle = (i / 140) * TAU;
      orbitPoints.push(
        new THREE.Vector3(Math.cos(angle) * 3.25, Math.sin(angle) * 2.16, -1.35)
      );
    }
    const orbitLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(orbitPoints),
      new THREE.LineBasicMaterial({
        color: 0xdce9ff,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
      })
    );
    stage.scene.add(orbitLine);

    const dust = createDust(80, 8.4);
    dust.position.z = -1.5;
    stage.scene.add(dust);

    // DOM that mirrors the 3D state.
    const readout = document.querySelector("[data-stage-readout]");
    const legendLinks = Array.from(
      document.querySelectorAll(".stage-legend a[data-project]")
    );

    let hoveredIndex = -1;
    let legendIndex = -1;

    const setReadout = (index) => {
      if (!readout) return;

      if (index < 0) {
        readout.textContent = "05 objects / select to open";
        return;
      }

      const token = tokens[index];
      readout.textContent = `${String(index + 1).padStart(2, "0")} / ${token.title}`;
    };

    const setLegendActive = (index) => {
      legendLinks.forEach((link, linkIndex) => {
        link.classList.toggle("is-active", linkIndex === index);
      });
    };

    const applyHover = (index) => {
      if (hoveredIndex === index) return;
      hoveredIndex = index;

      tokens.forEach((token, tokenIndex) => {
        token.hoverTarget = tokenIndex === index ? 1 : 0;
      });

      stage.setHovering(index >= 0);
      setReadout(index);
      setLegendActive(index);
    };

    legendLinks.forEach((link, index) => {
      const enter = () => {
        legendIndex = index;
        applyHover(index);
      };
      const leave = () => {
        if (legendIndex !== index) return;
        legendIndex = -1;
        applyHover(-1);
      };

      link.addEventListener("pointerenter", enter);
      link.addEventListener("pointerleave", leave);
      link.addEventListener("focus", enter);
      link.addEventListener("blur", leave);
    });

    const findTokenFromHit = (object) => {
      let node = object;
      while (node && node !== stage.root) {
        if (typeof node.userData.tokenIndex === "number") {
          return tokens[node.userData.tokenIndex];
        }
        node = node.parent;
      }
      return null;
    };

    stage.onTap(() => {
      if (!stage.pointer || stage.pointer.x > 1.5) return;
      const hits = stage.raycast(tokenRoots);

      for (const hit of hits) {
        const token = findTokenFromHit(hit.object);
        if (token) {
          window.location.href = token.url;
          return;
        }
      }
    });

    whenFontsReady(() => {
      refreshers.forEach((refresh) => refresh());
    });

    stage.onResize(({ width, height }) => {
      const aspect = width / height;
      const scale = clamp(aspect / 1.05, 0.77, 1);
      stage.root.scale.setScalar(scale);
    });

    stage.onUpdate((delta, elapsed) => {
      const motion = prefersReducedMotion() ? 0.1 : 1;
      const time = elapsed * motion;

      stage.root.rotation.y =
        stage.drag.x * 0.9 + Math.sin(time * 0.21) * 0.022 + stage.pointer.x * 0.012;
      stage.root.rotation.x =
        stage.drag.y * 0.7 + Math.cos(time * 0.18) * 0.012 - stage.pointer.y * 0.008;

      coreOrb.rotation.y = time * 0.25;
      coreOrb.rotation.x = time * 0.14;
      coreRingA.rotation.z = time * 0.06;
      coreRingB.rotation.z = -time * 0.045;
      core.position.y = 0.02 + Math.sin(time * 0.6) * 0.025;

      dust.rotation.z = time * 0.008;

      tokens.forEach((token, index) => {
        token.hoverValue = damp(token.hoverValue, token.hoverTarget, 8, delta);
        token.token.scale.setScalar(1 + token.hoverValue * 0.055);
        token.token.position.y =
          token.token.userData.baseY +
          Math.sin(time * 0.62 + token.token.userData.phase) * 0.055 * motion;

        const glow = token.token.userData.glow;
        if (glow && glow.material) {
          glow.material.opacity =
            token.token.userData.baseGlow + token.hoverValue * 0.16;
        }

        if (token.bars) {
          token.bars.forEach((bar, barIndex) => {
            const wobble =
              1 +
              Math.sin(time * 1.3 + barIndex * 0.56) *
                0.22 *
                motion *
                (barIndex % 7 === 0 ? 1.35 : 0.7);
            bar.scale.y = bar.userData.baseScale * wobble;
          });
          token.waveform.rotation.z = time * 0.03;
          token.mainDisc.rotation.z = -time * 0.07;
        }

        if (token.cards) {
          token.cards.forEach((card, cardIndex) => {
            const base = card.userData.basePosition;
            const float = Math.sin(time * 0.7 + card.userData.phase) * 0.016 * motion;
            card.position.z = base.z + float + token.hoverValue * 0.06;
            card.position.y =
              base.y +
              Math.sin(time * 0.45 + cardIndex * 1.2) * 0.009 * motion;
          });
        }

        if (token.nodes) {
          token.nodes.forEach(({ node, baseY, phase }) => {
            node.position.y =
              baseY + Math.sin(time * 0.8 + phase) * 0.024 * motion;
          });
          token.signalRing.material.opacity =
            0.65 + Math.sin(time * 1.7) * 0.2 * motion;
          token.centerGlow.material.opacity =
            0.68 + Math.sin(time * 1.5 + 0.4) * 0.14 * motion;
        }

      });

      if (legendIndex < 0 && !stage.interaction.isDown) {
        const inside =
          stage.pointer.x > -1.05 &&
          stage.pointer.x < 1.05 &&
          stage.pointer.y > -1.05 &&
          stage.pointer.y < 1.05;

        if (!inside) {
          applyHover(-1);
        } else {
          const hits = stage.raycast(tokenRoots);
          let nextIndex = -1;

          for (const hit of hits) {
            const token = findTokenFromHit(hit.object);
            if (token) {
              nextIndex = token.index;
              break;
            }
          }

          applyHover(nextIndex);
        }
      }

    });

    stage.start();
  }
}
