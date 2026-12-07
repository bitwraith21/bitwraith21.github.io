import {
  THREE,
  createStage,
  makeCanvasSurface,
  makeScreenMaterial,
  makeChrome,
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
  paintSpellCard,
  paintSpellChip,
} from "./textures.js?v=20261207-spell";

const EXAMPLES = [
  {
    amount: "82,345,678.98",
    words:
      "Eighty Two Million Three Hundred Forty Five Thousand Six Hundred Seventy Eight & 98/100",
    formula: "=SPELLNUMBER(A1)",
    cents: "98/100 CENTS",
  },
  {
    amount: "1,500",
    words: "One Thousand Five Hundred",
    formula: "=SPELLNUMBER(A2)",
    cents: "WHOLE AMOUNT",
  },
  {
    amount: "−25.50",
    words: "Negative Twenty Five & 50/100",
    formula: "=SPELLNUMBER(A3)",
    cents: "50/100 CENTS",
  },
  {
    amount: "45.67",
    words: "Forty Five & 67/100 Euros",
    formula: '=SPELLNUMBER(A4,"Euros",1,2)',
    cents: "67/100 CENTS",
  },
];

const canvas = document.querySelector("[data-spell-scene]");

if (canvas) {
  const stage = createStage(canvas, {
    fov: 31,
    camera: [0, 0.15, 9.8],
    target: [0, 0.08, 0],
    accent: 0xc08bff,
    exposure: 1.04,
    maxDragX: 0.36,
    maxDragY: 0.18,
  });

  if (stage) {
    const sceneRoot = new THREE.Group();
    stage.root.add(sceneRoot);

    const glow = makeGlowSprite(0xc08bff, 8.6, 0.09);
    glow.position.set(0.2, 0.25, -2.1);
    stage.scene.add(glow);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.003, 6, 180),
      new THREE.MeshBasicMaterial({
        color: 0xd9c9ff,
        transparent: true,
        opacity: 0.12,
        toneMapped: false,
      })
    );
    halo.position.z = -1.2;
    sceneRoot.add(halo);

    const haloSmall = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.0018, 5, 160),
      new THREE.MeshBasicMaterial({
        color: 0x6d46ff,
        transparent: true,
        opacity: 0.18,
        toneMapped: false,
      })
    );
    haloSmall.position.z = -1.05;
    haloSmall.rotation.z = 0.26;
    sceneRoot.add(haloSmall);

    // A faint grid, like a ledger page seen from an angle.
    const grid = new THREE.Group();
    const gridMaterial = new THREE.LineBasicMaterial({
      color: 0xb99cff,
      transparent: true,
      opacity: 0.065,
    });
    for (let i = 0; i < 11; i += 1) {
      grid.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-3.9, -2.2 + i * 0.44, 0),
            new THREE.Vector3(3.9, -2.2 + i * 0.44, 0),
          ]),
          gridMaterial
        )
      );
    }
    for (let i = 0; i < 16; i += 1) {
      grid.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-3.5 + i * 0.47, -2.2, 0),
            new THREE.Vector3(-3.5 + i * 0.47, 2.2, 0),
          ]),
          gridMaterial
        )
      );
    }
    grid.position.set(0, 0, -0.9);
    grid.rotation.set(-0.12, -0.16, 0.02);
    sceneRoot.add(grid);

    // The central card.
    const cardGroup = new THREE.Group();
    cardGroup.position.set(0, 0.12, 0.2);
    cardGroup.rotation.set(-0.11, -0.13, 0.012);
    sceneRoot.add(cardGroup);

    const cardEdge = new THREE.Mesh(
      roundedBox(4.94, 2.96, 0.11, 0.09, 4),
      makeChrome(0xb5a3d7, 0.3)
    );
    cardEdge.position.z = -0.06;
    cardGroup.add(cardEdge);

    const cardBody = new THREE.Mesh(
      roundedBox(4.82, 2.84, 0.12, 0.07, 4),
      makeMatte(0x07071b, 0.58)
    );
    cardGroup.add(cardBody);

    let exampleIndex = 0;
    const cardSurface = makeCanvasSurface(1400, 824, (ctx, width, height) =>
      paintSpellCard(ctx, width, height, EXAMPLES[exampleIndex])
    );
    whenFontsReady(() => {
      cardSurface.draw((ctx, width, height) =>
        paintSpellCard(ctx, width, height, EXAMPLES[exampleIndex])
      );
    });

    const cardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.62, 2.64),
      makeScreenMaterial(cardSurface.texture)
    );
    cardFace.position.z = 0.072;
    cardGroup.add(cardFace);

    const cardGlow = makeGlowSprite(0xc08bff, 3.6, 0.14);
    cardGlow.position.z = -0.4;
    cardGroup.add(cardGlow);

    // Side examples frame the main card.
    const sideSpecs = [
      {
        amount: "−25.50",
        words: "Negative Twenty Five & 50/100",
        position: [-3.12, 1.44, 0.92],
        rotation: 0.1,
        index: 2,
        scale: 0.82,
      },
      {
        amount: "1,500",
        words: "One Thousand Five Hundred",
        position: [3.02, -1.52, 1.02],
        rotation: -0.08,
        index: 3,
        scale: 0.8,
      },
    ];

    const chips = [];
    sideSpecs.forEach((spec, chipIndex) => {
      const chipGroup = new THREE.Group();
      chipGroup.position.set(...spec.position);
      chipGroup.rotation.set(0.03, spec.rotation * 0.3, spec.rotation);
      chipGroup.scale.setScalar(spec.scale);
      sceneRoot.add(chipGroup);

      const chipEdge = new THREE.Mesh(
        roundedBox(2.02, 1.2, 0.06, 0.07, 3),
        makeChrome(0x9f8dbe, 0.34)
      );
      chipEdge.position.z = -0.04;
      chipGroup.add(chipEdge);

      const chipSurface = makeCanvasSurface(520, 318, (ctx, width, height) =>
        paintSpellChip(ctx, width, height, {
          amount: spec.amount,
          words: spec.words,
          index: spec.index,
        })
      );
      whenFontsReady(() => {
        chipSurface.draw((ctx, width, height) =>
          paintSpellChip(ctx, width, height, {
            amount: spec.amount,
            words: spec.words,
            index: spec.index,
          })
        );
      });

      const chipFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.08),
        makeScreenMaterial(chipSurface.texture)
      );
      chipFace.position.z = 0.02;
      chipGroup.add(chipFace);

      const chipGlow = makeGlowSprite(0xc08bff, 1.25, 0.11);
      chipGlow.position.z = -0.24;
      chipGroup.add(chipGlow);

      chips.push({
        group: chipGroup,
        baseY: spec.position[1],
        phase: chipIndex * 1.8 + 0.4,
        glow: chipGlow,
      });
    });

    // A small cents coin, because the fraction matters.
    const coinGroup = new THREE.Group();
    coinGroup.position.set(-2.58, -1.68, 1.3);
    coinGroup.rotation.set(0.22, -0.2, -0.16);
    sceneRoot.add(coinGroup);

    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.08, 48),
      makeChrome(0xd7c8f5, 0.18)
    );
    coin.rotation.x = Math.PI / 2;
    coinGroup.add(coin);

    const coinInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.085, 48),
      makeMatte(0x241647, 0.45)
    );
    coinInner.rotation.x = Math.PI / 2;
    coinInner.position.z = 0.01;
    coinGroup.add(coinInner);

    const coinMark = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.012, 8, 48),
      new THREE.MeshBasicMaterial({
        color: 0xc08bff,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      })
    );
    coinMark.position.z = 0.06;
    coinGroup.add(coinMark);

    const coinGlow = makeGlowSprite(0xc08bff, 1.2, 0.18);
    coinGlow.position.z = 0.02;
    coinGroup.add(coinGlow);

    // A few floating shards give the composition depth.
    const shards = [];
    const shardMaterial = new THREE.MeshStandardMaterial({
      color: 0xd6c1ff,
      metalness: 0.4,
      roughness: 0.28,
      emissive: 0x3a1b77,
      emissiveIntensity: 0.6,
    });
    for (let i = 0; i < 5; i += 1) {
      const shard = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.075, 0.075),
        shardMaterial
      );
      shard.position.set(-3.35 + i * 1.68, 2.42 + (i % 2) * 0.26, -0.34 - i * 0.12);
      shard.rotation.set(0.4 + i * 0.7, 0.25 * i, 0.15);
      shard.userData.baseY = shard.position.y;
      shard.userData.phase = i * 1.3;
      shards.push(shard);
      sceneRoot.add(shard);
    }

    const dust = createDust(76, 8.6);
    dust.position.z = -1.35;
    stage.scene.add(dust);

    /* ------------------------------------------------------------
       Interaction
       ------------------------------------------------------------ */

    const status = document.querySelector("[data-scene-status]");
    const control = document.querySelector("[data-scene-action]");

    let pulse = 0;
    let totalTime = 0;

    const drawExample = () => {
      cardSurface.draw((ctx, width, height) =>
        paintSpellCard(ctx, width, height, EXAMPLES[exampleIndex])
      );
      if (status) {
        status.textContent = `EXAMPLE / 0${exampleIndex + 1}`;
      }
    };

    const nextExample = () => {
      exampleIndex = (exampleIndex + 1) % EXAMPLES.length;
      pulse = 1;
      drawExample();
    };

    if (control) {
      control.addEventListener("click", nextExample);
    }

    stage.onTap(() => {
      if (totalTime < 0.4) return;
      nextExample();
    });

    whenFontsReady(drawExample);

    stage.onResize(({ width, height }) => {
      const aspect = width / height;
      const scale = clamp(aspect / 1.75, 0.6, 1);
      sceneRoot.scale.setScalar(scale);
      sceneRoot.position.y = aspect < 1.2 ? 0.1 : 0;
    });

    stage.onUpdate((delta, elapsed) => {
      totalTime = elapsed;
      const motion = prefersReducedMotion() ? 0.1 : 1;
      const time = elapsed * motion;

      pulse = damp(pulse, 0, 6.5, delta);
      cardGroup.scale.setScalar(1 + pulse * 0.022);
      cardGlow.material.opacity = 0.1 + pulse * 0.1 + Math.sin(time * 0.75) * 0.02;
      cardGroup.position.y = 0.12 + Math.sin(time * 0.5) * 0.018 * motion;

      chips.forEach((chip, index) => {
        chip.group.position.y =
          chip.baseY +
          Math.sin(time * 0.62 + chip.phase) * 0.035 * motion +
          Math.sin(time * 0.2 + index) * 0.01;
        chip.glow.material.opacity =
          0.09 + Math.sin(time * 1.1 + chip.phase) * 0.025;
      });

      coinGroup.rotation.z = -0.16 + Math.sin(time * 0.55) * 0.08 * motion;
      coinGlow.material.opacity = 0.13 + Math.sin(time * 1.2) * 0.05;

      shards.forEach((shard, index) => {
        shard.position.y =
          shard.userData.baseY +
          Math.sin(time * 0.56 + shard.userData.phase) * 0.035 * motion;
        shard.rotation.x += delta * (0.04 + index * 0.01) * motion;
        shard.rotation.y += delta * 0.03 * motion;
      });

      halo.rotation.z = Math.sin(time * 0.15) * 0.03;
      haloSmall.rotation.z = 0.26 + time * 0.02;

      dust.rotation.z = time * 0.008;
    });

    stage.start();
  }
}
