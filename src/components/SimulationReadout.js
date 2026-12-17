class SimulationReadout extends HTMLElement {
  connectedCallback() {
    this.innerHTML = /* html */ `
      <div class="readout-heading">
        <h3>Resultados</h3>
      </div>
      <div class="elapsed-time-card">
        <div class="elapsed-time-copy">
          <span>Tempo de ensaio</span>
        </div>
        <strong id="readout-clock" role="timer" aria-live="off">0 s</strong>
      </div>
      <section class="simulation-readout" aria-label="Medidas da simulação">
        <div class="simulation-metric">
          <span class="metric-label">Temperatura do corpo A</span>
          <strong id="readout-temp-a">—</strong>
          <span class="metric-detail" id="readout-material-a"></span>
        </div>
        <div class="simulation-metric">
          <span class="metric-label">Temperatura do corpo B</span>
          <strong id="readout-temp-b">—</strong>
          <span class="metric-detail" id="readout-material-b"></span>
        </div>
        <div class="simulation-metric">
          <span class="metric-label">Taxa de calor (Φ)</span>
          <strong id="readout-power">—</strong>
          <span class="metric-detail" id="readout-direction"></span>
        </div>
        <div class="simulation-metric">
          <span class="metric-label">Energia acumulada (Q)</span>
          <strong id="readout-energy">—</strong>
        </div>
      </section>
      <div class="equilibrium-meter">
        <div class="meter-copy"><span>Diferença atual entre os corpos</span><strong id="readout-delta">—</strong></div>
        <div class="meter-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="equilibrium-progress"></span></div>
        <span class="meter-caption" id="readout-progress">0% de redução desde o início</span>
      </div>
    `;
  }

  update(configuration, state, initialDifference) {
    const difference = state.temperatureA - state.temperatureB;
    const progress =
      initialDifference === 0
        ? 100
        : Math.min(
            100,
            Math.max(0, 100 * (1 - Math.abs(difference) / initialDifference)),
          );
    this.querySelector("#readout-temp-a").textContent =
      `${format(state.temperatureA)} °C`;
    this.querySelector("#readout-temp-b").textContent =
      `${format(state.temperatureB)} °C`;
    this.querySelector("#readout-material-a").textContent =
      `Começou em ${format(configuration.initialTemperatureA)} °C · ${configuration.materialA.name}`;
    this.querySelector("#readout-material-b").textContent =
      `Começou em ${format(configuration.initialTemperatureB)} °C · ${configuration.materialB.name}`;
    this.querySelector("#readout-power").textContent =
      `${format(Math.abs(state.heatRate))} W`;
    this.querySelector("#readout-energy").textContent =
      `${format(Math.abs(state.energyTransferred))} J`;
    this.querySelector("#readout-direction").textContent =
      state.heatRate === 0
        ? "Sem fluxo líquido"
        : state.heatRate > 0
          ? "Do corpo A para B"
          : "Do corpo B para A";
    this.querySelector("#readout-clock").textContent = formatDuration(
      state.elapsedSeconds,
    );
    this.querySelector("#readout-delta").textContent =
      `${format(Math.abs(difference))} °C`;
    this.querySelector("#equilibrium-progress").style.width = `${progress}%`;
    this.querySelector(".meter-track").setAttribute(
      "aria-valuenow",
      progress.toFixed(2),
    );
    this.querySelector("#readout-progress").textContent =
      initialDifference === 0
        ? "Os corpos já começam em equilíbrio"
        : `${format(progress)}% de redução desde o início`;
  }
}

function format(value) {
  return new Intl.NumberFormat("pt-BR", { maximumSignificantDigits: 4 }).format(
    value,
  );
}

function formatDuration(seconds) {
  if (seconds < 60) return `${format(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes} min ${format(seconds - minutes * 60)} s`;
}

customElements.define("simulation-readout", SimulationReadout);
