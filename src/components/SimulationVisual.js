class SimulationVisual extends HTMLElement {
  connectedCallback() {
    this.innerHTML = /* html */ `
      <div class="simulation-visual-frame">
        <canvas aria-label="Esquema da condução de calor entre dois corpos"></canvas>
        <div class="visual-labels" aria-hidden="true">
          <span><i class="swatch swatch-hot"></i>quente</span>
          <span><i class="swatch swatch-cold"></i>frio</span>
          <span class="visual-method"></span>
        </div>
      </div>
    `;

    this.canvas = this.querySelector("canvas");
    this.context = this.canvas.getContext("2d");
    this.resizeObserver = new ResizeObserver(() => this.draw());
    this.resizeObserver.observe(this.canvas);
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
  }

  update(configuration, state, running) {
    this.configuration = configuration;
    this.state = state;
    this.running = running;
    const bridgeAppearance = getMaterialAppearance(
      configuration.linkMaterial,
      (state.temperatureA + state.temperatureB) / 2,
    );
    const materialAppearanceA = getMaterialAppearance(
      configuration.materialA,
      state.temperatureA,
    );
    const materialAppearanceB = getMaterialAppearance(
      configuration.materialB,
      state.temperatureB,
    );
    this.querySelector(".visual-method").textContent =
      `${bridgeAppearance.name} · k ${format(configuration.conductivity)} W/(m·K)`;
    this.canvas.setAttribute(
      "aria-label",
      `Condução por ${bridgeAppearance.name}. Corpo A: ${materialAppearanceA.name}, ${format(state.temperatureA)} graus Celsius. Corpo B: ${materialAppearanceB.name}, ${format(state.temperatureB)} graus Celsius. Área ${format(configuration.area)} metros quadrados, comprimento ${format(configuration.thickness * 100)} centímetros.`,
    );
    this.draw();
  }

  draw() {
    if (!this.context || !this.canvas) return;
    const bounds = this.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const pixelRatio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(bounds.width * pixelRatio);
    const pixelHeight = Math.round(bounds.height * pixelRatio);
    if (
      this.canvas.width !== pixelWidth ||
      this.canvas.height !== pixelHeight
    ) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    const context = this.context;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
    if (!this.configuration || !this.state) return;

    drawScene(
      context,
      bounds.width,
      bounds.height,
      this.configuration,
      this.state,
      this.running,
    );
  }
}

class MaterialSwatch extends HTMLElement {
  connectedCallback() {
    if (this.canvas) return;
    this.innerHTML =
      '<canvas role="img" aria-label="Amostra de material"></canvas>';
    this.canvas = this.querySelector("canvas");
    this.context = this.canvas.getContext("2d");
    this.resizeObserver = new ResizeObserver(() => this.draw());
    this.resizeObserver.observe(this.canvas);
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
  }

  update(material, temperature, bodyLabel) {
    this.material = material;
    this.temperature = temperature;
    this.bodyLabel = bodyLabel;
    const appearance = getMaterialAppearance(material, temperature);
    const temperatureDescription =
      temperature === null
        ? "temperatura inválida"
        : `${format(temperature)} graus Celsius`;
    this.canvas?.setAttribute(
      "aria-label",
      `${bodyLabel}: ${appearance.name}, ${temperatureDescription}. Textura do material com tonalidade térmica.`,
    );
    this.displayName = appearance.name;
    this.draw();
    return this.displayName;
  }

  draw() {
    if (!this.context || !this.canvas) return;
    const bounds = this.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const pixelRatio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(bounds.width * pixelRatio);
    const pixelHeight = Math.round(bounds.height * pixelRatio);
    if (
      this.canvas.width !== pixelWidth ||
      this.canvas.height !== pixelHeight
    ) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (this.material) {
      drawMaterialSurface(
        this.context,
        0,
        0,
        bounds.width,
        bounds.height,
        getMaterialAppearance(this.material, this.temperature).id,
        this.temperature,
        8,
      );
    }
  }
}

const MATERIAL_TEXTURES = Object.freeze({
  copper: { colors: ["#7d472c", "#d18c56", "#91502f"], pattern: "metal" },
  aluminum: { colors: ["#67767d", "#d6dcdd", "#89969b"], pattern: "metal" },
  steel: { colors: ["#4c585e", "#bac2c4", "#69767c"], pattern: "metal" },
  concrete: { colors: ["#77766f", "#c5c0b3", "#949188"], pattern: "concrete" },
  glass: { colors: ["#3c8295", "#c4e3e5", "#629eaa"], pattern: "glass" },
  water: { colors: ["#12577a", "#49a3bc", "#176d91"], pattern: "water" },
  steam: { colors: ["#9daeb4", "#f0f3f4", "#bac6ca"], pattern: "steam" },
  wood: { colors: ["#603a27", "#c38750", "#805032"], pattern: "wood" },
  brick: { colors: ["#743f31", "#c17a58", "#985744"], pattern: "brick" },
  wool: { colors: ["#8a806f", "#e0d4b8", "#afa187"], pattern: "wool" },
});

function drawScene(context, width, height, configuration, state, running) {
  const temperatureA = state.temperatureA;
  const temperatureB = state.temperatureB;
  const materialAppearanceA = getMaterialAppearance(
    configuration.materialA,
    temperatureA,
  );
  const materialAppearanceB = getMaterialAppearance(
    configuration.materialB,
    temperatureB,
  );
  const margin = Math.max(12, width * 0.025);
  const baseBodyWidth = Math.min(280, Math.max(112, width * 0.32));
  const massScaleA = bodyMassScale(configuration.massA);
  const massScaleB = bodyMassScale(configuration.massB);
  const reservedBridge = Math.max(28, width * 0.22);
  const fitWidth = Math.max(0, width - margin * 2 - reservedBridge);
  const widthScale = Math.min(
    1,
    fitWidth / (baseBodyWidth * (massScaleA + massScaleB)),
  );
  const bodyWidthA = baseBodyWidth * massScaleA * widthScale;
  const bodyWidthB = baseBodyWidth * massScaleB * widthScale;
  const maximumBridge = Math.max(
    16,
    width - bodyWidthA - bodyWidthB - margin * 2,
  );
  const minimumBridge = Math.min(maximumBridge, Math.max(28, width * 0.14));
  const pathFraction = Math.max(
    0,
    Math.min(1, (configuration.thickness * 100 - 2) / 98),
  );
  const bridgeWidth =
    minimumBridge + (maximumBridge - minimumBridge) * pathFraction;
  const baseBodyHeight = Math.min(270, Math.max(150, height * 0.65));
  const maxBodyHeight = Math.min(300, height * 0.72);
  const bodyHeightA = Math.min(maxBodyHeight, baseBodyHeight * massScaleA);
  const bodyHeightB = Math.min(maxBodyHeight, baseBodyHeight * massScaleB);
  const centerY = (height - 52) / 2;
  const sceneLeft = (width - bodyWidthA - bridgeWidth - bodyWidthB) / 2;
  const bridgeStart = sceneLeft + bodyWidthA;
  const bridgeEnd = bridgeStart + bridgeWidth;
  const areaFraction = Math.max(
    0,
    Math.min(1, (configuration.area - 0.01) / 0.99),
  );
  const maxBridgeHeight = Math.min(160, height * 0.46);
  const bridgeHeight = 18 + (maxBridgeHeight - 18) * areaFraction;
  const phase = running ? state.elapsedSeconds * 1.2 : 0;
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#fffaf6");
  background.addColorStop(0.55, "#fff");
  background.addColorStop(1, "#f8eee9");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  drawConductionBridge(context, {
    start: bridgeStart,
    end: bridgeEnd,
    centerY,
    height: bridgeHeight,
    materialId: getMaterialAppearance(
      configuration.linkMaterial,
      (temperatureA + temperatureB) / 2,
    ).id,
    temperatureA,
    temperatureB,
  });
  drawBody(
    context,
    sceneLeft,
    centerY - bodyHeightA / 2,
    bodyWidthA,
    bodyHeightA,
    {
      label: "CORPO A",
      material: materialAppearanceA.name,
      materialId: materialAppearanceA.id,
      mass: configuration.massA,
      temperature: temperatureA,
    },
  );
  drawBody(
    context,
    bridgeEnd,
    centerY - bodyHeightB / 2,
    bodyWidthB,
    bodyHeightB,
    {
      label: "CORPO B",
      material: materialAppearanceB.name,
      materialId: materialAppearanceB.id,
      mass: configuration.massB,
      temperature: temperatureB,
    },
  );

  drawEnergyPackets(
    context,
    bridgeStart,
    bridgeEnd,
    centerY,
    state.heatRate,
    phase,
    running,
  );

  context.textAlign = "center";
  context.fillStyle = "#5b4540";
  context.font = "700 11px system-ui, sans-serif";
  context.fillText(
    `A = ${format(configuration.area)} m²  ·  L = ${format(configuration.thickness * 100)} cm`,
    width / 2,
    height - 27,
  );
  context.fillStyle = "#a00000";
  context.font = "700 12px system-ui, sans-serif";
  context.fillText(
    state.heatRate === 0
      ? "ΔT = 0 · equilíbrio térmico"
      : `Fluxo de calor: corpo ${state.heatRate > 0 ? "A → B" : "B → A"}`,
    width / 2,
    height - 10,
  );
}

function getMaterialAppearance(material, temperature) {
  const isVapor =
    material.id === "water" &&
    Number.isFinite(temperature) &&
    temperature > 100;
  return {
    id: isVapor ? "steam" : material.id,
    name: isVapor ? `${material.name} · vapor` : material.name,
  };
}

function bodyMassScale(mass) {
  return Math.max(0.7, Math.min(1.5, 1 + Math.log2(mass / 0.5) * 0.08));
}

function drawConductionBridge(context, bridge) {
  const {
    start,
    end,
    centerY,
    height,
    materialId,
    temperatureA,
    temperatureB,
  } = bridge;
  const width = end - start;
  if (width <= 10) return;

  const top = centerY - height / 2;
  context.save();
  context.shadowColor = "rgba(35, 29, 27, .25)";
  context.shadowBlur = 18;
  context.shadowOffsetY = 8;
  roundedRect(context, start, top, width, height, 8);
  context.fillStyle = "#8b817a";
  context.fill();
  context.shadowColor = "transparent";
  roundedRect(context, start, top, width, height, 8);
  context.clip();
  drawMaterialSurface(context, start, top, width, height, materialId, null, 8);

  const heatGradient = context.createLinearGradient(start, 0, end, 0);
  heatGradient.addColorStop(0, thermalOverlay(temperatureA));
  heatGradient.addColorStop(1, thermalOverlay(temperatureB));
  context.fillStyle = heatGradient;
  context.fillRect(start, top, width, height);

  context.beginPath();
  context.moveTo(start + 8, top + 5);
  context.lineTo(end - 8, top + 5);
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.lineWidth = 2;
  context.stroke();
  context.restore();

  context.save();
  roundedRect(context, start, top, width, height, 8);
  context.strokeStyle = "rgba(255,255,255,.8)";
  context.lineWidth = 1.5;
  context.stroke();
  context.restore();
}

function drawBody(context, x, y, width, height, body) {
  context.save();
  context.shadowColor = "rgba(48, 34, 29, .22)";
  context.shadowBlur = 22;
  context.shadowOffsetY = 9;
  roundedRect(context, x, y, width, height, 18);
  context.fillStyle = "#fff";
  context.fill();
  context.shadowColor = "transparent";
  roundedRect(context, x, y, width, height, 18);
  context.clip();
  drawMaterialSurface(
    context,
    x,
    y,
    width,
    height,
    body.materialId,
    body.temperature,
    18,
  );
  context.restore();

  context.save();
  roundedRect(context, x + 9, y + 9, width - 18, 24, 7);
  context.fillStyle = "rgba(255,255,255,.82)";
  context.fill();
  context.textAlign = "left";
  context.fillStyle = "#332b27";
  context.font = "700 10px system-ui, sans-serif";
  context.fillText(body.label, x + 17, y + 25);

  roundedRect(context, x + 9, y + height * 0.38, width - 18, 43, 9);
  context.fillStyle = "rgba(255,255,255,.83)";
  context.fill();
  context.fillStyle = "#292323";
  context.textAlign = "center";
  context.font = `700 ${Math.min(25, Math.max(16, width * 0.16))}px system-ui, sans-serif`;
  drawFittedText(
    context,
    `${format(body.temperature)} °C`,
    x + width / 2,
    y + height * 0.38 + 28,
    width - 30,
  );
  context.fillStyle = "#40332e";
  context.font = "700 10px system-ui, sans-serif";
  drawFittedText(
    context,
    body.material,
    x + width / 2,
    y + height * 0.73,
    width - 24,
  );
  roundedRect(context, x + 7, y + height - 27, width - 14, 20, 6);
  context.fillStyle = "rgba(255,255,255,.82)";
  context.fill();
  context.fillStyle = "#51443d";
  context.font = "600 9px system-ui, sans-serif";
  drawFittedText(
    context,
    `m = ${format(body.mass)} kg`,
    x + width / 2,
    y + height - 13,
    width - 20,
  );
  context.restore();
}

function drawMaterialSurface(
  context,
  x,
  y,
  width,
  height,
  materialId,
  temperature,
  radius,
) {
  const texture = MATERIAL_TEXTURES[materialId] ?? MATERIAL_TEXTURES.concrete;
  context.save();
  roundedRect(context, x, y, width, height, radius);
  context.clip();

  const base = context.createLinearGradient(x, y, x + width, y + height);
  base.addColorStop(0, texture.colors[0]);
  base.addColorStop(0.48, texture.colors[1]);
  base.addColorStop(1, texture.colors[2]);
  context.fillStyle = base;
  context.fillRect(x, y, width, height);
  drawTexturePattern(context, texture.pattern, x, y, width, height);

  if (temperature !== null && Number.isFinite(temperature)) {
    context.fillStyle = thermalOverlay(temperature);
    context.fillRect(x, y, width, height);
  }

  const sheen = context.createLinearGradient(x, y, x, y + height);
  sheen.addColorStop(0, "rgba(255,255,255,.2)");
  sheen.addColorStop(0.45, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(25,18,14,.12)");
  context.fillStyle = sheen;
  context.fillRect(x, y, width, height);
  context.restore();
}

function drawTexturePattern(context, pattern, x, y, width, height) {
  context.save();
  if (pattern === "metal") {
    for (let line = 0; line < height; line += 4) {
      context.beginPath();
      context.moveTo(x, y + line);
      context.lineTo(x + width, y + line);
      context.strokeStyle =
        line % 8 === 0 ? "rgba(255,255,255,.24)" : "rgba(35,35,35,.1)";
      context.lineWidth = 1;
      context.stroke();
    }
    for (let shine = 0; shine < 3; shine += 1) {
      const shineX = x + width * (0.25 + shine * 0.26);
      context.beginPath();
      context.moveTo(shineX, y);
      context.lineTo(shineX + width * 0.08, y + height);
      context.strokeStyle = "rgba(255,255,255,.16)";
      context.lineWidth = Math.max(2, width * 0.025);
      context.stroke();
    }
  } else if (pattern === "concrete") {
    for (let speck = 0; speck < 70; speck += 1) {
      const px = x + seededFraction(speck * 2 + 1) * width;
      const py = y + seededFraction(speck * 2 + 2) * height;
      const size = 0.7 + seededFraction(speck * 2 + 3) * 2.2;
      context.beginPath();
      context.arc(px, py, size, 0, Math.PI * 2);
      context.fillStyle =
        speck % 2 === 0 ? "rgba(53,50,45,.22)" : "rgba(255,255,255,.24)";
      context.fill();
    }
  } else if (pattern === "glass") {
    for (let pane = 0; pane < 5; pane += 1) {
      const paneX = x + width * (0.12 + pane * 0.19);
      context.beginPath();
      context.moveTo(paneX, y);
      context.lineTo(paneX - width * 0.08, y + height);
      context.strokeStyle = "rgba(255,255,255,.34)";
      context.lineWidth = Math.max(2, width * 0.025);
      context.stroke();
    }
  } else if (pattern === "water") {
    for (let wave = 0; wave < 8; wave += 1) {
      const waveY = y + height * (wave / 7);
      context.beginPath();
      context.moveTo(x, waveY);
      context.bezierCurveTo(
        x + width * 0.28,
        waveY - height * 0.12,
        x + width * 0.68,
        waveY + height * 0.12,
        x + width,
        waveY - height * 0.02,
      );
      context.strokeStyle =
        wave % 2 === 0 ? "rgba(220,249,255,.34)" : "rgba(4,48,80,.2)";
      context.lineWidth = 1.5;
      context.stroke();
    }
  } else if (pattern === "steam") {
    context.lineCap = "round";
    context.shadowColor = "rgba(255,255,255,.55)";
    context.shadowBlur = 7;
    for (let plume = 0; plume < 6; plume += 1) {
      const startX = x + width * (0.12 + plume * 0.15);
      const sway = Math.sin(plume * 1.7) * width * 0.06;
      context.beginPath();
      context.moveTo(startX, y + height);
      context.bezierCurveTo(
        startX + sway,
        y + height * 0.72,
        startX - sway,
        y + height * 0.46,
        startX + sway * 0.7,
        y + height * 0.08,
      );
      context.strokeStyle =
        plume % 2 === 0 ? "rgba(255,255,255,.58)" : "rgba(83,101,109,.22)";
      context.lineWidth = Math.max(3, width * 0.035);
      context.stroke();
    }
  } else if (pattern === "wood") {
    for (let grain = 0; grain < 12; grain += 1) {
      const grainY = y + height * (grain / 11);
      context.beginPath();
      context.moveTo(x, grainY);
      context.bezierCurveTo(
        x + width * 0.32,
        grainY + Math.sin(grain) * height * 0.06,
        x + width * 0.7,
        grainY - Math.cos(grain) * height * 0.05,
        x + width,
        grainY + Math.sin(grain * 0.6) * height * 0.04,
      );
      context.strokeStyle =
        grain % 2 === 0 ? "rgba(62,34,19,.32)" : "rgba(255,213,160,.25)";
      context.lineWidth = 1.2;
      context.stroke();
    }
    for (let knot = 0; knot < 2; knot += 1) {
      const knotX = x + width * (0.28 + knot * 0.48);
      const knotY = y + height * (0.34 + knot * 0.3);
      context.beginPath();
      context.ellipse(knotX, knotY, 8, 4, 0.15, 0, Math.PI * 2);
      context.strokeStyle = "rgba(67,35,19,.42)";
      context.lineWidth = 1.4;
      context.stroke();
    }
  } else if (pattern === "brick") {
    context.strokeStyle = "rgba(244,211,183,.55)";
    context.lineWidth = Math.max(2, height * 0.025);
    for (let row = 1; row < 4; row += 1) {
      const rowY = y + height * (row / 4);
      context.beginPath();
      context.moveTo(x, rowY);
      context.lineTo(x + width, rowY);
      context.stroke();
      const offset = row % 2 === 0 ? 0.25 : 0.5;
      for (let column = 0; column < 4; column += 1) {
        const jointX = x + width * ((column + offset) / 4);
        context.beginPath();
        context.moveTo(jointX, rowY - height / 4);
        context.lineTo(jointX, rowY);
        context.stroke();
      }
    }
  } else if (pattern === "wool") {
    for (let fiber = 0; fiber < 90; fiber += 1) {
      const px = x + seededFraction(fiber * 2 + 11) * width;
      const py = y + seededFraction(fiber * 2 + 12) * height;
      context.beginPath();
      context.arc(
        px,
        py,
        1 + seededFraction(fiber * 2 + 13) * 3,
        0,
        Math.PI * 2,
      );
      context.fillStyle =
        fiber % 2 === 0 ? "rgba(255,249,227,.38)" : "rgba(83,71,56,.2)";
      context.fill();
    }
  }
  context.restore();
}

function seededFraction(seed) {
  return Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
}

function thermalOverlay(temperature) {
  if (temperature === null || !Number.isFinite(temperature)) {
    return "rgba(255,255,255,0)";
  }
  if (temperature < 20) {
    const opacity = Math.min(0.38, ((20 - temperature) / 100) * 0.38);
    return `rgba(38, 117, 204, ${opacity})`;
  }
  const opacity = Math.min(0.4, ((temperature - 20) / 140) * 0.4);
  return `rgba(219, 47, 39, ${opacity})`;
}

function drawEnergyPackets(context, start, end, y, rate, phase, running) {
  if (rate === 0) return;
  const forward = rate > 0;
  const from = forward ? start : end;
  const to = forward ? end : start;
  const travel = to - from;
  const motion = running ? phase * 0.85 : 0;
  context.save();
  context.shadowColor = "#fff2ce";
  context.shadowBlur = 15;
  for (let index = 0; index < 5; index += 1) {
    const position = (index / 5 + motion) % 1;
    context.beginPath();
    context.arc(
      from + travel * position,
      y,
      index === 0 ? 5 : 3.5,
      0,
      Math.PI * 2,
    );
    context.fillStyle = "#fff2ce";
    context.fill();
  }
  drawArrowHead(context, to, y, forward ? 0 : Math.PI, "#fff2ce");
  context.restore();
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function drawArrowHead(context, x, y, angle, color) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(-8, -5);
  context.lineTo(-8, 5);
  context.closePath();
  context.fillStyle = color;
  context.fill();
  context.restore();
}

function drawFittedText(context, text, x, y, maxWidth) {
  let display = String(text);
  while (display.length > 3 && context.measureText(display).width > maxWidth) {
    display = `${display.slice(0, -2).trimEnd()}…`;
  }
  context.fillText(display, x, y, maxWidth);
}

function format(value) {
  return new Intl.NumberFormat("pt-BR", { maximumSignificantDigits: 4 }).format(
    value,
  );
}

customElements.define("simulation-visual", SimulationVisual);
customElements.define("material-swatch", MaterialSwatch);
