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
  fitCamera,
  damp,
} from "./stage.js?v=20261127-theme";
import { paintPhotoTile, paintSpreadsheet, roundedRect } from "./textures.js?v=20261127-theme";

function paintFormulaPlaque(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
  roundedRect(ctx, 2, 2, width - 4, height - 4, 44);
  ctx.fillStyle = "rgba(4,6,20,0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(181,160,255,0.46)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "rgba(181,160,255,0.74)";
  ctx.font = '500 23px "SFMono-Regular", Consolas, monospace';
  ctx.letterSpacing = "3px";
  ctx.textBaseline = "middle";
  ctx.fillText("CELL B2 / LOCAL PATH", 44, 52);

  ctx.fillStyle = "#b5a0ff";
  ctx.font = '500 48px "SFMono-Regular", Consolas, monospace';
  ctx.fillText("=IMAGELOCAL(A2)", 44, 123);

  ctx.fillStyle = "rgba(231,241,255,0.54)";
  ctx.font = '400 24px "SFMono-Regular", Consolas, monospace';
  ctx.fillText("→ C:\\Photos\\coast.jpg", 486, 125);
}

const canvas = document.querySelector("[data-excel-scene]");

if (canvas) {
  const stage = createStage(canvas, {
    fov: 31,
    camera: [0, 0.1, 9],
    target: [0, 0.1, 0],
    accent: 0xb5a0ff,
    exposure: 1.02,
    maxDragX: 0.38,
    maxDragY: 0.2,
  });

  if (stage) {
    const sceneRoot = new THREE.Group();
    stage.root.add(sceneRoot);

    const glow = makeGlowSprite(0xb5a0ff, 8.4, 0.08);
    glow.position.set(0.4, 0.5, -2.1);
    stage.scene.add(glow);

    const outline = new THREE.Mesh(
      roundedBox(7.15, 4.95, 0.025, 0.14, 3),
      new THREE.MeshBasicMaterial({
        color: 0x8b96ad,
        transparent: true,
        opacity: 0.09,
        toneMapped: false,
      })
    );
    outline.position.set(0.22, 0.02, -0.9);
    outline.rotation.set(-0.16, -0.21, 0.01);
    sceneRoot.add(outline);

    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 0.16, 0.12);
    boardGroup.rotation.set(-0.16, -0.21, 0.012);
    sceneRoot.add(boardGroup);

    const boardMaterial = new THREE.MeshStandardMaterial({
      color: 0xe4e9f4,
      metalness: 0.06,
      roughness: 0.64,
      envMapIntensity: 0.85,
    });

    const chromeEdge = new THREE.Mesh(
      roundedBox(6.62, 4.38, 0.14, 0.1, 4),
      makeChrome(0x9eabc2, 0.3)
    );
    chromeEdge.position.z = -0.07;
    boardGroup.add(chromeEdge);

    const board = new THREE.Mesh(
      roundedBox(6.48, 4.24, 0.13, 0.08, 4),
      boardMaterial
    );
    boardGroup.add(board);

    const paperSurface = makeCanvasSurface(1400, 900, (ctx, width, height) =>
      paintSpreadsheet(ctx, width, height)
    );
    whenFontsReady(() => {
      paperSurface.draw((ctx, width, height) => paintSpreadsheet(ctx, width, height));
    });

    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(6.22, 4.0),
      new THREE.MeshBasicMaterial({
        map: paperSurface.texture,
        toneMapped: false,
      })
    );
    paper.position.z = 0.07;
    boardGroup.add(paper);

    // Cell selection outline.
    const selection = new THREE.Group();
    const selectionMaterial = new THREE.MeshBasicMaterial({
      color: 0x7050e8,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });
    const selectionY = -0.7;
    const selectionX = -2.15;
    const selectionW = 1.38;
    const selectionH = 0.55;

    const topRule = new THREE.Mesh(
      new THREE.PlaneGeometry(selectionW, 0.016),
      selectionMaterial
    );
    topRule.position.set(selectionX, selectionY + selectionH / 2, 0.083);
    selection.add(topRule);

    const bottomRule = topRule.clone();
    bottomRule.position.y = selectionY - selectionH / 2;
    selection.add(bottomRule);

    const leftRule = new THREE.Mesh(
      new THREE.PlaneGeometry(0.016, selectionH),
      selectionMaterial
    );
    leftRule.position.set(selectionX - selectionW / 2, selectionY, 0.083);
    selection.add(leftRule);

    const rightRule = leftRule.clone();
    rightRule.position.x = selectionX + selectionW / 2;
    selection.add(rightRule);

    const selectionCorner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.1),
      selectionMaterial
    );
    selectionCorner.position.set(
      selectionX + selectionW / 2,
      selectionY - selectionH / 2,
      0.084
    );
    selection.add(selectionCorner);
    boardGroup.add(selection);

    // A fine grid floats behind the sheet.
    const grid = new THREE.Group();
    const gridMaterial = new THREE.LineBasicMaterial({
      color: 0xaab8d2,
      transparent: true,
      opacity: 0.075,
    });
    for (let i = 0; i < 12; i += 1) {
      const horizontal = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-3.9, -2.4 + i * 0.44, 0),
        new THREE.Vector3(3.9, -2.4 + i * 0.44, 0),
      ]);
      grid.add(new THREE.Line(horizontal, gridMaterial));
    }
    for (let i = 0; i < 18; i += 1) {
      const vertical = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-3.9 + i * 0.46, -2.4, 0),
        new THREE.Vector3(-3.9 + i * 0.46, 2.45, 0),
      ]);
      grid.add(new THREE.Line(vertical, gridMaterial));
    }
    grid.position.z = -0.4;
    grid.rotation.set(-0.16, -0.21, 0.012);
    sceneRoot.add(grid);

    /* ------------------------------------------------------------
       Pictures
       ------------------------------------------------------------ */

    const photoSpecs = [
      {
        x: -1.95,
        y: 0.9,
        z: 0.5,
        width: 1.42,
        height: 1.0,
        rotation: -0.07,
        baseVariant: 0,
      },
      {
        x: 0.12,
        y: 1.02,
        z: 0.36,
        width: 1.28,
        height: 0.9,
        rotation: 0.06,
        baseVariant: 1,
      },
      {
        x: 1.94,
        y: -0.5,
        z: 0.62,
        width: 1.34,
        height: 0.94,
        rotation: -0.035,
        baseVariant: 2,
      },
    ];

    const cards = [];
    const cardSurfaces = [];
    let recalcCount = 0;

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0xe9eef9,
      metalness: 0.08,
      roughness: 0.5,
      envMapIntensity: 0.9,
    });

    photoSpecs.forEach((spec, cardIndex) => {
      const card = new THREE.Group();
      card.position.set(spec.x, spec.y, spec.z);
      card.rotation.set(0.04, spec.rotation * 0.5, spec.rotation);
      card.userData.base = card.position.clone();
      card.userData.baseRotationZ = spec.rotation;
      card.userData.phase = cardIndex * 1.2;
      card.userData.hover = 0;
      card.userData.hoverTarget = 0;
      card.userData.recalcDelay = cardIndex * 0.07;
      card.userData.spec = spec;

      const surface = makeCanvasSurface(420, 296, (ctx, width, height) =>
        paintPhotoTile(ctx, width, height, spec.baseVariant)
      );
      cardSurfaces.push({ surface, variant: spec.baseVariant });

      const frame = new THREE.Mesh(
        roundedBox(spec.width, spec.height, 0.05, 0.035, 3),
        frameMaterial
      );
      card.add(frame);

      const photo = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.width - 0.085, spec.height - 0.085),
        new THREE.MeshBasicMaterial({
          map: surface.texture,
          toneMapped: false,
        })
      );
      photo.position.z = 0.027;
      card.add(photo);

      const accentRule = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.width - 0.085, 0.012),
        new THREE.MeshBasicMaterial({
          color: 0xb5a0ff,
          transparent: true,
          opacity: 0.8,
          toneMapped: false,
        })
      );
      accentRule.position.set(0, -spec.height / 2 + 0.06, 0.029);
      card.add(accentRule);

      const cardGlow = makeGlowSprite(0xb5a0ff, spec.width * 2.2, 0.1);
      cardGlow.position.z = -0.25;
      card.add(cardGlow);
      card.userData.glow = cardGlow;

      // A faint tether down to the cell.
      const tetherGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -spec.z + 0.09),
      ]);
      const tether = new THREE.Line(
        tetherGeometry,
        new THREE.LineBasicMaterial({
          color: 0xb5a0ff,
          transparent: true,
          opacity: 0.16,
          toneMapped: false,
        })
      );
      tether.position.set(0, -spec.height / 2, 0);
      card.add(tether);

      boardGroup.add(card);
      cards.push(card);
    });

    const targetMarkers = [
      [-1.95, -0.65],
      [0.12, -0.65],
      [1.94, -1.8],
    ];
    targetMarkers.forEach(([x, y]) => {
      const marker = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.16),
        new THREE.MeshBasicMaterial({
          color: 0xb5a0ff,
          transparent: true,
          opacity: 0.17,
          toneMapped: false,
        })
      );
      marker.position.set(x, y, 0.082);
      boardGroup.add(marker);
    });

    /* ------------------------------------------------------------
       Formula plaque
       ------------------------------------------------------------ */

    const formulaSurface = makeCanvasSurface(900, 200, paintFormulaPlaque);
    whenFontsReady(() => {
      formulaSurface.draw(paintFormulaPlaque);
    });

    const formulaPlaque = new THREE.Group();
    formulaPlaque.position.set(0.45, -2.05, 1.22);
    formulaPlaque.rotation.set(0.02, -0.08, 0.015);
    sceneRoot.add(formulaPlaque);

    const plaqueFrame = new THREE.Mesh(
      roundedBox(4.16, 0.96, 0.1, 0.08, 4),
      makeMatte(0x070b16, 0.62)
    );
    formulaPlaque.add(plaqueFrame);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.02, 0.9),
      makeScreenMaterial(formulaSurface.texture)
    );
    plaque.position.z = 0.058;
    formulaPlaque.add(plaque);

    const plaqueGlow = makeGlowSprite(0xb5a0ff, 2.3, 0.12);
    plaqueGlow.position.z = -0.3;
    formulaPlaque.add(plaqueGlow);

    const floatingCubes = [];
    const cubeMaterial = new THREE.MeshStandardMaterial({
      color: 0xb6a4ff,
      metalness: 0.45,
      roughness: 0.28,
      emissive: 0x22166b,
      emissiveIntensity: 0.55,
    });

    for (let i = 0; i < 4; i += 1) {
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.1),
        cubeMaterial
      );
      cube.position.set(-3.0 + i * 2.1, 2.55 + (i % 2) * 0.34, -0.7 - i * 0.12);
      cube.rotation.set(0.4 + i, 0.3 * i, 0.2);
      cube.userData.baseY = cube.position.y;
      cube.userData.phase = i * 1.4;
      floatingCubes.push(cube);
      sceneRoot.add(cube);
    }

    const dust = createDust(70, 8.8);
    dust.position.z = -1.3;
    stage.scene.add(dust);

    /* ------------------------------------------------------------
       Interaction
       ------------------------------------------------------------ */

    const status = document.querySelector("[data-scene-status]");
    const control = document.querySelector("[data-scene-action]");

    let recalcStart = -1;
    let totalTime = 0;
    let hoverCard = -1;
    let statusTimeout = null;

    const recalculate = () => {
      recalcCount += 1;
      recalcStart = totalTime;

      cardSurfaces.forEach(({ surface, variant }, index) => {
        const nextVariant = (variant + 1) % 4;
        cardSurfaces[index].variant = nextVariant;
        surface.draw((ctx, width, height) =>
          paintPhotoTile(ctx, width, height, nextVariant)
        );
      });

      if (status) {
        status.textContent = "RECALCULATED / F9";
        if (statusTimeout) window.clearTimeout(statusTimeout);
        statusTimeout = window.setTimeout(() => {
          if (status) status.textContent = "READY / F9";
        }, 1400);
      }
    };

    if (control) {
      control.addEventListener("click", () => {
        recalculate();
      });
    }

    const setHover = (index) => {
      if (hoverCard === index) return;
      hoverCard = index;
      cards.forEach((card, cardIndex) => {
        card.userData.hoverTarget = cardIndex === index ? 1 : 0;
      });
      stage.setHovering(index >= 0);
    };

    stage.onTap(() => {
      if (stage.pointer.x > 1.5) return;
      const hits = stage.raycast(cards);
      if (hits.length > 0) recalculate();
    });

    stage.onResize(({ width, height }) => {
      const aspect = width / height;
      fitCamera(stage.camera, {
        width: 8.2,
        height: 6.15,
        aspect,
        padding: aspect < 1 ? 1.03 : 1.09,
        rise: 0.1,
        target: new THREE.Vector3(0, 0.02, 0),
      });

      sceneRoot.scale.setScalar(1);
      formulaPlaque.visible = aspect >= 1.2;
    });

    stage.onUpdate((delta, elapsed) => {
      totalTime = elapsed;
      const motion = prefersReducedMotion() ? 0.15 : 1;
      const time = elapsed * motion;

      sceneRoot.rotation.y =
        stage.drag.x * 0.6 + Math.sin(time * 0.19) * 0.014 + stage.pointer.x * 0.025;
      sceneRoot.rotation.x =
        stage.drag.y * 0.48 + Math.cos(time * 0.16) * 0.01 - stage.pointer.y * 0.01;

      boardGroup.position.y = 0.16 + Math.sin(time * 0.52) * 0.018;
      boardGroup.rotation.z = 0.012 + Math.sin(time * 0.27) * 0.004;
      outline.position.y = 0.02 + Math.sin(time * 0.52 + 0.2) * 0.018;

      cards.forEach((card, index) => {
        const base = card.userData.base;
        const hover = damp(card.userData.hover, card.userData.hoverTarget, 7, delta);
        card.userData.hover = hover;

        let recalcLift = 0;
        if (recalcStart >= 0) {
          const local = Math.max(0, elapsed - recalcStart - card.userData.recalcDelay);
          const decay = Math.exp(-local * 3.3);
          recalcLift = Math.max(0, Math.sin(local * 17)) * 0.22 * decay;
          if (local > 1.2) card.userData.hoverTarget = 0;
        }

        card.position.z =
          base.z + hover * 0.2 + recalcLift + Math.sin(time * 0.7 + card.userData.phase) * 0.016;
        card.position.y =
          base.y + Math.sin(time * 0.44 + card.userData.phase) * 0.014;
        card.rotation.z =
          card.userData.baseRotationZ + Math.sin(time * 0.3 + index) * 0.006;
        card.scale.setScalar(0.96 + hover * 0.055 + recalcLift * 0.18);

        if (card.userData.glow) {
          card.userData.glow.material.opacity = 0.07 + hover * 0.13;
        }
      });

      floatingCubes.forEach((cube, index) => {
        cube.rotation.x = time * (0.14 + index * 0.02) + index;
        cube.rotation.y = time * 0.12 + index * 0.4;
        cube.position.y =
          cube.userData.baseY + Math.sin(time * 0.5 + cube.userData.phase) * 0.055;
      });

      formulaPlaque.position.y =
        -2.05 + Math.sin(time * 0.48 + 1.2) * 0.025;
      formulaPlaque.rotation.z = 0.015 + Math.sin(time * 0.35) * 0.004;
      plaqueGlow.material.opacity = 0.1 + Math.sin(time * 0.65) * 0.018;
      selectionMaterial.opacity = 0.65 + Math.sin(time * 1.2) * 0.15;
      dust.rotation.z = time * 0.006;

      if (!stage.interaction.isDown) {
        const inside =
          stage.pointer.x > -1.15 &&
          stage.pointer.x < 1.15 &&
          stage.pointer.y > -1.15 &&
          stage.pointer.y < 1.15;

        if (!inside) {
          setHover(-1);
        } else {
          const hits = stage.raycast(cards);
          if (hits.length > 0) {
            let node = hits[0].object;
            while (node && !cards.includes(node)) node = node.parent;
            setHover(node ? cards.indexOf(node) : -1);
          } else {
            setHover(-1);
          }
        }
      }
    });

    stage.start();
  }
}
