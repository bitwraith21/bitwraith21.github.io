const SANS = '"Instrument Sans", "Segoe UI", sans-serif';
const SERIF = '"Instrument Serif", Georgia, serif';
const MONO = '"SFMono-Regular", "Cascadia Code", Consolas, monospace';

export function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function grain(ctx, width, height, amount = 0.1, seed = 7) {
  const random = seeded(seed);
  const dots = Math.floor((width * height) / 650);

  ctx.save();
  for (let i = 0; i < dots; i += 1) {
    const alpha = random() * amount;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(random() * width, random() * height, 1, 1);
  }
  ctx.restore();
}

function setFont(ctx, weight, size, family = SANS, style = "normal") {
  ctx.font = `${style} ${weight} ${size}px ${family}`;
}

/**
 * Abstract broadcast still used on the OBS monitor.
 */
export function paintBroadcast(ctx, width, height, camera = 1) {
  const warm = camera !== 2;
  const accent = warm ? "#ff7a50" : "#8eb0ff";
  const accentRgb = warm ? "255,122,80" : "142,176,255";

  const base = ctx.createLinearGradient(0, 0, width, height);
  if (warm) {
    base.addColorStop(0, "#241208");
    base.addColorStop(0.48, "#180f0a");
    base.addColorStop(1, "#070a08");
  } else {
    base.addColorStop(0, "#07151d");
    base.addColorStop(0.54, "#0a1118");
    base.addColorStop(1, "#070807");
  }
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  const bloom = ctx.createRadialGradient(
    width * (warm ? 0.72 : 0.27),
    height * 0.45,
    0,
    width * (warm ? 0.72 : 0.27),
    height * 0.45,
    width * 0.54
  );
  bloom.addColorStop(0, `rgba(${accentRgb},0.84)`);
  bloom.addColorStop(0.25, `rgba(${accentRgb},0.36)`);
  bloom.addColorStop(1, `rgba(${accentRgb},0)`);
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);

  const cool = ctx.createRadialGradient(
    width * 0.16,
    height * 0.82,
    0,
    width * 0.16,
    height * 0.82,
    width * 0.44
  );
  cool.addColorStop(0, "rgba(66,113,133,0.32)");
  cool.addColorStop(1, "rgba(66,113,133,0)");
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();

  // Abstract set pieces / studio light.
  ctx.save();
  ctx.translate(width * 0.66, height * 0.4);
  ctx.rotate(-0.22);
  ctx.strokeStyle = `rgba(${accentRgb},0.16)`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.21 + i * 22, height * 0.28 + i * 13, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.5;
  const figureGradient = ctx.createLinearGradient(0, height * 0.46, 0, height);
  figureGradient.addColorStop(0, warm ? "#32180b" : "#102630");
  figureGradient.addColorStop(1, "#050605");
  ctx.fillStyle = figureGradient;
  ctx.beginPath();
  ctx.ellipse(width * 0.32, height * 0.76, width * 0.2, height * 0.48, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Vignette and scanlines.
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.18,
    width / 2,
    height / 2,
    width * 0.72
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.58)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = "#ffffff";
  for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1);
  ctx.restore();

  grain(ctx, width, height, 0.11, camera === 2 ? 17 : 9);

  // Top status strip.
  ctx.save();
  const strip = ctx.createLinearGradient(0, 0, 0, height * 0.18);
  strip.addColorStop(0, "rgba(4,5,4,0.7)");
  strip.addColorStop(1, "rgba(4,5,4,0)");
  ctx.fillStyle = strip;
  ctx.fillRect(0, 0, width, height * 0.18);

  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(241,239,231,0.68)";
  setFont(ctx, 500, width * 0.012, MONO);
  ctx.letterSpacing = `${width * 0.0018}px`;
  ctx.fillText(`PROGRAM / CAM 0${camera}`, width * 0.04, height * 0.07);

  ctx.fillStyle = "rgba(241,239,231,0.42)";
  ctx.textAlign = "right";
  ctx.fillText("14:32:08:12", width * 0.96, height * 0.07);
  ctx.restore();

  // LIVE flag.
  ctx.save();
  const liveX = width * 0.04;
  const liveY = height * 0.125;
  const liveW = width * 0.09;
  const liveH = height * 0.052;
  roundedRect(ctx, liveX, liveY, liveW, liveH, liveH / 2);
  ctx.fillStyle = "rgba(9,10,8,0.76)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(liveX + liveH * 0.5, liveY + liveH * 0.5, liveH * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = "#ff4b35";
  ctx.fill();
  ctx.fillStyle = "#f1efe7";
  setFont(ctx, 600, liveH * 0.3, MONO);
  ctx.textBaseline = "middle";
  ctx.fillText("LIVE", liveX + liveH * 0.82, liveY + liveH * 0.52);
  ctx.restore();

  // Lower third.
  ctx.save();
  const lx = width * 0.04;
  const lh = height * 0.17;
  const ly = height - height * 0.12 - lh;
  const lw = width * 0.54;
  roundedRect(ctx, lx, ly, lw, lh, 4);
  ctx.fillStyle = "rgba(7,8,7,0.82)";
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(lx, ly, 4, lh);
  ctx.fillStyle = accent;
  setFont(ctx, 600, lh * 0.19, MONO);
  ctx.textBaseline = "middle";
  ctx.letterSpacing = `${width * 0.0015}px`;
  ctx.fillText(warm ? "THE LATE DESK / LIVE" : "FIELD NOTES / SPECIAL", lx + lh * 0.27, ly + lh * 0.3);
  ctx.fillStyle = "#f1efe7";
  setFont(ctx, 500, lh * 0.36, SANS);
  ctx.fillText(warm ? "Studio One, tonight." : "The signal from Studio Two.", lx + lh * 0.27, ly + lh * 0.63);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(241,239,231,0.35)";
  setFont(ctx, 500, lh * 0.16, MONO);
  ctx.fillText(warm ? "27 NOV / 2026" : "CAM 02 / WIDE", lx + lw - lh * 0.24, ly + lh * 0.62);
  ctx.restore();

  // Audio meter and ticker.
  ctx.save();
  const meterX = width * 0.91;
  const meterY = height * 0.7;
  const rows = 14;

  for (let i = 0; i < rows; i += 1) {
    const h = height * 0.008;
    const y = meterY + i * h * 1.6;
    const lit = i < (camera === 2 ? 10 : 12);
    ctx.fillStyle = lit
      ? i > rows - 4
        ? "#ffb25e"
        : accent
      : "rgba(241,239,231,0.11)";
    ctx.globalAlpha = lit ? 0.8 : 1;
    ctx.fillRect(meterX, y, i > rows - 4 ? width * 0.014 : width * 0.022, h);
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(241,239,231,0.34)";
  setFont(ctx, 500, width * 0.0095, MONO);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.letterSpacing = `${width * 0.0012}px`;
  ctx.fillText("48 kHz  ·  1080p50  ·  PGM 1", width * 0.04, height * 0.955);
  ctx.restore();
}

/**
 * A phone camera viewfinder for LAN Lens.
 */
export function paintViewfinder(ctx, width, height, variant = 0, offline = false) {
  const palettes = [
    ["#0c1d2a", "#1f6670", "rgba(112,217,209,0.45)", "rgba(19,43,56,1)"],
    ["#1b1421", "#704062", "rgba(255,172,188,0.34)", "rgba(43,26,41,1)"],
    ["#151b12", "#60713a", "rgba(208,234,148,0.32)", "rgba(31,40,24,1)"],
  ];
  const palette = palettes[variant % palettes.length];
  const accent = "#8eb0ff";

  ctx.fillStyle = "#06090d";
  ctx.fillRect(0, 0, width, height);

  if (!offline) {
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, palette[0]);
    background.addColorStop(1, palette[3]);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    const windowGlow = ctx.createRadialGradient(
      width * 0.68,
      height * 0.3,
      0,
      width * 0.68,
      height * 0.3,
      height * 0.44
    );
    windowGlow.addColorStop(0, palette[2]);
    windowGlow.addColorStop(0.38, palette[1]);
    windowGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = windowGlow;
    ctx.fillRect(0, 0, width, height);

    // Window frame.
    ctx.save();
    ctx.strokeStyle = "rgba(231,241,236,0.18)";
    ctx.lineWidth = 3;
    ctx.strokeRect(width * 0.54, height * 0.15, width * 0.32, height * 0.35);
    ctx.beginPath();
    ctx.moveTo(width * 0.7, height * 0.15);
    ctx.lineTo(width * 0.7, height * 0.5);
    ctx.moveTo(width * 0.54, height * 0.32);
    ctx.lineTo(width * 0.86, height * 0.32);
    ctx.stroke();
    ctx.restore();

    // Soft shapes in the foreground.
    ctx.save();
    ctx.fillStyle = "rgba(2,5,7,0.56)";
    ctx.beginPath();
    ctx.ellipse(width * 0.24, height * 0.9, width * 0.45, height * 0.28, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.85, height * 0.71, width * 0.25, height * 0.23, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const random = seeded(11 + variant * 7);
    ctx.save();
    for (let i = 0; i < 18; i += 1) {
      const x = random() * width;
      const y = height * 0.1 + random() * height * 0.55;
      const r = 3 + random() * 16;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235,248,244,${0.03 + random() * 0.08})`;
      ctx.fill();
    }
    ctx.restore();

    const vignette = ctx.createRadialGradient(
      width / 2,
      height / 2,
      width * 0.12,
      width / 2,
      height / 2,
      height * 0.64
    );
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.62)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  } else {
    const dark = ctx.createLinearGradient(0, 0, 0, height);
    dark.addColorStop(0, "#0a0f14");
    dark.addColorStop(1, "#050607");
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);
  }

  grain(ctx, width, height, 0.06, 21 + variant);

  // Viewfinder guides.
  ctx.save();
  ctx.strokeStyle = offline ? "rgba(141,154,170,0.24)" : "rgba(244,247,242,0.8)";
  ctx.lineWidth = 4;
  const m = width * 0.065;
  const arm = width * 0.09;
  const top = height * 0.14;
  const bottom = height * 0.8;

  ctx.beginPath();
  ctx.moveTo(m, top + arm);
  ctx.lineTo(m, top);
  ctx.lineTo(m + arm, top);
  ctx.moveTo(width - m - arm, top);
  ctx.lineTo(width - m, top);
  ctx.lineTo(width - m, top + arm);
  ctx.moveTo(m, bottom - arm);
  ctx.lineTo(m, bottom);
  ctx.lineTo(m + arm, bottom);
  ctx.moveTo(width - m - arm, bottom);
  ctx.lineTo(width - m, bottom);
  ctx.lineTo(width - m, bottom - arm);
  ctx.stroke();

  // Center reticle.
  ctx.strokeStyle = "rgba(244,247,242,0.4)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.46, width * 0.035, 0, Math.PI * 2);
  ctx.moveTo(width / 2 - width * 0.08, height * 0.46);
  ctx.lineTo(width / 2 - width * 0.02, height * 0.46);
  ctx.moveTo(width / 2 + width * 0.02, height * 0.46);
  ctx.lineTo(width / 2 + width * 0.08, height * 0.46);
  ctx.stroke();
  ctx.restore();

  // Top and bottom bars.
  ctx.save();
  const topGradient = ctx.createLinearGradient(0, 0, 0, height * 0.2);
  topGradient.addColorStop(0, "rgba(3,5,7,0.8)");
  topGradient.addColorStop(1, "rgba(3,5,7,0)");
  ctx.fillStyle = topGradient;
  ctx.fillRect(0, 0, width, height * 0.2);

  const bottomGradient = ctx.createLinearGradient(0, height * 0.78, 0, height);
  bottomGradient.addColorStop(0, "rgba(3,5,7,0)");
  bottomGradient.addColorStop(1, "rgba(3,5,7,0.88)");
  ctx.fillStyle = bottomGradient;
  ctx.fillRect(0, height * 0.78, width, height * 0.22);

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (offline) {
    ctx.fillStyle = "rgba(218,225,235,0.6)";
    setFont(ctx, 500, width * 0.042, MONO);
    ctx.fillText("SIGNAL LOST", m, height * 0.22);

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(218,225,235,0.35)";
    setFont(ctx, 400, width * 0.11, SANS);
    ctx.fillText("OFFLINE", width / 2, height * 0.42);

    ctx.strokeStyle = "rgba(142,176,255,0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width / 2, height * 0.46, width * 0.12, 0.25, Math.PI * 1.45);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(width / 2, height * 0.46, width * 0.016, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "rgba(246,248,245,0.9)";
    setFont(ctx, 500, width * 0.034, MONO);
    ctx.fillText("REC", m, height * 0.075);
    ctx.fillStyle = "#ff584b";
    ctx.beginPath();
    ctx.arc(m - width * 0.042, height * 0.075, width * 0.014, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(246,248,245,0.78)";
    ctx.fillText("HD  ·  00:24", width - m, height * 0.075);

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    setFont(ctx, 500, width * 0.036, MONO);
    ctx.fillText("FEED 0" + (variant + 1), width / 2, height * 0.86);

    ctx.strokeStyle = "rgba(246,248,245,0.26)";
    ctx.lineWidth = 1;
    const shutterY = height * 0.915;
    ctx.beginPath();
    ctx.arc(width / 2, shutterY, width * 0.075, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, shutterY, width * 0.058, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(width * 0.18, shutterY, width * 0.03, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(246,248,245,0.48)";
    ctx.beginPath();
    ctx.arc(width * 0.82, shutterY, width * 0.028, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Abstract photographs for the IMAGELOCAL spreadsheet tiles.
 */
export function paintPhotoTile(ctx, width, height, variant = 0) {
  const palettes = [
    ["#f5c887", "#d56e52", "#5b302c", "#211d19"],
    ["#d5ece8", "#6aaab6", "#28515f", "#17313a"],
    ["#d8d6a8", "#83956b", "#414d3c", "#20251f"],
    ["#e3b6b0", "#98708b", "#3f3551", "#171721"],
  ];
  const colors = palettes[variant % palettes.length];

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, colors[0]);
  sky.addColorStop(0.54, colors[1]);
  sky.addColorStop(1, colors[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = "rgba(255,246,226,0.72)";
  ctx.beginPath();
  ctx.arc(width * 0.68, height * 0.33, width * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = colors[2];
  ctx.beginPath();
  ctx.moveTo(0, height * 0.7);
  ctx.lineTo(width * 0.26, height * 0.49);
  ctx.lineTo(width * 0.47, height * 0.66);
  ctx.lineTo(width * 0.7, height * 0.42);
  ctx.lineTo(width, height * 0.65);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.92;
  ctx.fillStyle = colors[3];
  ctx.beginPath();
  ctx.moveTo(0, height * 0.83);
  ctx.lineTo(width * 0.31, height * 0.63);
  ctx.lineTo(width * 0.55, height * 0.78);
  ctx.lineTo(width * 0.8, height * 0.6);
  ctx.lineTo(width, height * 0.78);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  grain(ctx, width, height, 0.09, 13 + variant * 5);

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);
  ctx.restore();
}

/**
 * Small paper-like spreadsheet surface for the Excel object.
 */
export function paintSpreadsheet(ctx, width, height) {
  ctx.fillStyle = "#eeeae0";
  ctx.fillRect(0, 0, width, height);

  // Formula bar.
  ctx.fillStyle = "#f6f3eb";
  ctx.fillRect(0, 0, width, height * 0.115);
  ctx.strokeStyle = "#d5d0c3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.115);
  ctx.lineTo(width, height * 0.115);
  ctx.moveTo(width * 0.105, 0);
  ctx.lineTo(width * 0.105, height * 0.115);
  ctx.stroke();

  ctx.fillStyle = "#6f7b6d";
  setFont(ctx, 600, height * 0.041, MONO);
  ctx.textBaseline = "middle";
  ctx.fillText("fx", width * 0.045, height * 0.058);

  ctx.fillStyle = "#35433b";
  setFont(ctx, 400, height * 0.034, MONO);
  ctx.fillText("=IMAGELOCAL(A2)", width * 0.135, height * 0.057);

  // Grid geometry.
  const gutter = width * 0.055;
  const header = height * 0.105;
  const startY = height * 0.115;
  const cols = 6;
  const rows = 7;
  const colW = (width - gutter) / cols;
  const rowH = (height - startY - header) / rows;

  const selectedCol = 1;
  const selectedRow = 2;

  // Selection.
  ctx.fillStyle = "rgba(85,180,126,0.15)";
  ctx.fillRect(
    gutter + selectedCol * colW,
    startY + header + selectedRow * rowH,
    colW,
    rowH
  );
  ctx.strokeStyle = "#4cac77";
  ctx.lineWidth = 3;
  ctx.strokeRect(
    gutter + selectedCol * colW + 1,
    startY + header + selectedRow * rowH + 1,
    colW - 2,
    rowH - 2
  );

  // Header strip.
  ctx.fillStyle = "#e5e1d7";
  ctx.fillRect(gutter, startY, width - gutter, header);
  ctx.strokeStyle = "#d0cabd";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gutter, startY + header);
  ctx.lineTo(width, startY + header);
  ctx.stroke();

  ctx.fillStyle = "#71786d";
  setFont(ctx, 500, height * 0.022, MONO);
  ctx.textAlign = "center";
  for (let c = 0; c < cols; c += 1) {
    ctx.fillText(String.fromCharCode(65 + c), gutter + c * colW + colW / 2, startY + header / 2);
  }

  ctx.textAlign = "center";
  for (let r = 0; r < rows; r += 1) {
    ctx.fillText(String(r + 1), gutter / 2, startY + header + r * rowH + rowH / 2);
  }

  // Grid.
  ctx.strokeStyle = "#d8d2c5";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= cols; c += 1) {
    const x = gutter + c * colW;
    ctx.moveTo(x, startY + header);
    ctx.lineTo(x, height);
  }
  for (let r = 0; r <= rows; r += 1) {
    const y = startY + header + r * rowH;
    ctx.moveTo(gutter, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Column A paths.
  const paths = [
    "C:\\Photos\\coast.jpg",
    "C:\\Photos\\forest.png",
    "C:\\Photos\\dusk.jpg",
    "C:\\Photos\\studio.jpg",
    "C:\\Photos\\portrait.jpg",
  ];
  ctx.textAlign = "left";
  ctx.fillStyle = "#5e615a";
  setFont(ctx, 400, height * 0.022, MONO);
  for (let r = 0; r < paths.length; r += 1) {
    const max = colW - 14;

    ctx.save();
    ctx.beginPath();
    ctx.rect(gutter + 8, startY + header + r * rowH + 4, max, rowH - 8);
    ctx.clip();
    ctx.fillText(paths[r], gutter + 9, startY + header + r * rowH + rowH / 2);
    ctx.restore();
  }

  // Header accents.
  ctx.fillStyle = "#5a8d6b";
  ctx.fillRect(gutter + selectedCol * colW, startY, colW, 4);
  ctx.textAlign = "right";
  ctx.fillStyle = "#81877c";
  setFont(ctx, 500, height * 0.018, MONO);
  ctx.fillText("Sheet 1", width - width * 0.02, height * 0.967);

  // Paper texture.
  grain(ctx, width, height, 0.045, 31);
}

/**
 * A track display card for Station Pilot.
 */
export function paintTrackCard(ctx, width, height) {
  ctx.fillStyle = "rgba(9,11,8,0.94)";
  roundedRect(ctx, 0, 0, width, height, 18);
  ctx.fill();

  ctx.strokeStyle = "rgba(241,239,231,0.16)";
  ctx.lineWidth = 2;
  roundedRect(ctx, 1, 1, width - 2, height - 2, 17);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#d7ff61";
  setFont(ctx, 500, height * 0.072, MONO);
  ctx.fillText("ON AIR / DECK A", width * 0.07, height * 0.18);

  ctx.fillStyle = "#f1efe7";
  setFont(ctx, 500, height * 0.18, SANS);
  ctx.fillText("Zombie", width * 0.07, height * 0.43);

  ctx.fillStyle = "rgba(241,239,231,0.52)";
  setFont(ctx, 400, height * 0.105, SANS);
  ctx.fillText("The Cranberries", width * 0.07, height * 0.6);

  // Progress.
  ctx.fillStyle = "rgba(241,239,231,0.15)";
  ctx.fillRect(width * 0.07, height * 0.75, width * 0.86, 3);
  ctx.fillStyle = "#d7ff61";
  ctx.fillRect(width * 0.07, height * 0.75, width * 0.63, 3);

  ctx.fillStyle = "rgba(241,239,231,0.42)";
  setFont(ctx, 400, height * 0.075, MONO);
  ctx.fillText("02:41", width * 0.07, height * 0.86);
  ctx.textAlign = "right";
  ctx.fillText("04:16", width * 0.93, height * 0.86);
}

/**
 * A small chrome-ish album label for the vinyl record.
 */
export function paintRecordLabel(ctx, width, height) {
  ctx.fillStyle = "#d7ff61";
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, width / 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#13170d";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setFont(ctx, 600, height * 0.17, MONO);
  ctx.fillText("STATION", width / 2, height * 0.39);
  ctx.fillText("PILOT", width / 2, height * 0.58);

  ctx.fillStyle = "rgba(19,23,13,0.48)";
  setFont(ctx, 500, height * 0.08, MONO);
  ctx.fillText("33 ⅓ RPM", width / 2, height * 0.74);

  ctx.strokeStyle = "rgba(19,23,13,0.26)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, width * 0.34, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * Tiny status chip for the LAN Lens ring.
 */
export function paintLensBadge(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
  roundedRect(ctx, 1, 1, width - 2, height - 2, height / 2);
  ctx.fillStyle = "rgba(7,10,14,0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(142,176,255,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#8eb0ff";
  ctx.beginPath();
  ctx.arc(height * 0.5, height * 0.5, height * 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e8edf5";
  setFont(ctx, 500, height * 0.28, MONO);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = "1px";
  ctx.fillText("LAN LENS", height * 0.78, height * 0.52);
}
