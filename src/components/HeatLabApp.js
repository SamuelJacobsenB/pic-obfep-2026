import {
  initialSimulationState,
  stepThermalExchange,
} from "../physics/heat.js";

export class HeatLabApp extends HTMLElement {
  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    this.speed = 1;
    this.running = false;
    this.finished = false;

    this.innerHTML = /* html */ `
      <header class="site-header">
        <a class="brand" href="#inicio" aria-label="Calor em trânsito, início">
          <img class="brand-logo" src="./assets/logo.png" alt="OBFEP 2026 · Olimpíada Brasileira de Física das Escolas Públicas" />
        </a>
        <a class="info-link" href="#informacoes">
          🛈 Informações
        </a>
      </header>

      <main id="inicio" class="lab-shell">
        <section class="intro" aria-labelledby="page-title">
          <p class="eyebrow">LABORATÓRIO DE FÍSICA - PROGRAMA PIC</p>
          <h1 id="page-title" tabindex="-1">Condução de calor na <br /> <em> Construção Civil</em></h1>
        </section>

        <section class="lab-section section-setup" data-panel="1" aria-labelledby="step-title-1">
          <div class="step-heading">
            <h2 id="step-title-1" tabindex="-1">Configure os materiais e as condições</h2>
          </div>

          <experiment-setup></experiment-setup>
        </section>

        <section class="lab-section section-simulation" data-panel="2" aria-labelledby="step-title-2" hidden>
          <div class="step-heading">
            <h2 id="step-title-2" tabindex="-1">Simulação do fluxo de calor</h2>
          </div>

          <div class="simulator">
            <simulation-visual></simulation-visual>
            <simulation-controls></simulation-controls>
            <simulation-readout></simulation-readout>
          </div>

          <experiment-summary></experiment-summary>
        </section>

        <section id="informacoes" class="additional-info">
          <div>
            <h2 id="additional-info-title">Informações adicionais</h2>
            <p>
              Esta simulação considera condições ideais. Os corpos trocam calor
              apenas pela ponte de condução, sem perdas para o ambiente,
              fontes externas de energia ou qualquer tipo de interferência.
            </p>
          </div>
          <footer class="project-credit">
            <p>
              Projeto desenvolvido por <strong>Samuel Jacobsen Barcellos</strong>,
              bolsista do PIC Jr (Programa de Iniciação Científica Júnior da
              Olimpíada Brasileira de Física das Escolas Públicas), sob
              orientação da professora de física
              <strong>Ádila Motta Leite Seferin</strong>.
            </p>
          </footer>
        </section>

      </main>
    `;

    this.visual = this.querySelector("simulation-visual");
    this.controls = this.querySelector("simulation-controls");
    this.readout = this.querySelector("simulation-readout");
    this.summary = this.querySelector("experiment-summary");
    this.addEventListener("setup-complete", (event) =>
      this.prepareSimulation(event.detail.configuration),
    );
    this.addEventListener("setup-change", (event) =>
      this.updatePreparedConfiguration(event.detail.configuration),
    );
    this.addEventListener("setup-invalid", () =>
      this.invalidatePreparedConfiguration(),
    );

    this.addEventListener("simulation-toggle", () => this.toggleSimulation());
    this.addEventListener("simulation-reset", () => this.resetSimulation());
    this.addEventListener("simulation-speed", (event) => {
      this.speed = event.detail.speed;
      this.updateControls();
    });
  }

  prepareSimulation(configuration) {
    this.hasPreparedSimulation = true;
    this.configuration = configuration;
    this.initializeSimulationState();
    this.pauseSimulation();
    this.refreshSimulation();
    const simulation = this.querySelector('[data-panel="2"]');
    simulation.hidden = false;
    this.scrollToSection(2);
  }

  updatePreparedConfiguration(configuration) {
    if (!this.hasPreparedSimulation) return;
    this.configuration = configuration;
    this.initializeSimulationState();
    this.pauseSimulation();
    this.refreshSimulation();
    this.querySelector('[data-panel="2"]').hidden = false;
  }

  invalidatePreparedConfiguration() {
    if (!this.configuration) return;
    this.configuration = null;
    this.pauseSimulation();
    this.querySelector('[data-panel="2"]').hidden = true;
  }

  initializeSimulationState() {
    this.state = initialSimulationState(this.configuration);
    this.initialDifference = Math.abs(
      this.state.temperatureA - this.state.temperatureB,
    );
    this.started = false;
    this.finished = this.initialDifference < 0.01;
  }

  scrollToSection(step) {
    const panel = this.querySelector(`[data-panel="${step}"]`);
    if (!panel || panel.hidden) return;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    panel.querySelector("[tabindex='-1']")?.focus({ preventScroll: true });
  }

  toggleSimulation() {
    if (!this.configuration || this.finished) return;
    if (this.running) {
      this.pauseSimulation();
      this.refreshSimulation();
      return;
    }
    this.running = true;
    this.started = true;
    this.lastFrame = null;
    this.updateControls();
    this.animationFrame = requestAnimationFrame((time) => this.animate(time));
  }

  animate(time) {
    if (!this.running) return;
    if (this.lastFrame !== null) {
      const frameSeconds = Math.min((time - this.lastFrame) / 1000, 0.03);
      if (frameSeconds > 0) {
        this.state = stepThermalExchange(
          this.configuration,
          this.state,
          frameSeconds * this.speed,
        );
      }
    }
    this.lastFrame = time;
    const difference = Math.abs(
      this.state.temperatureA - this.state.temperatureB,
    );
    if (difference < 0.01) {
      this.finished = true;
      this.pauseSimulation();
      this.refreshSimulation();
      return;
    }

    this.visual.update(this.configuration, this.state, true);
    if (time - (this.lastReadoutTime ?? 0) > 100) {
      this.readout.update(
        this.configuration,
        this.state,
        this.initialDifference,
      );
      this.lastReadoutTime = time;
    }
    this.animationFrame = requestAnimationFrame((nextTime) =>
      this.animate(nextTime),
    );
  }

  pauseSimulation() {
    this.running = false;
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    this.animationFrame = null;
    this.updateControls();
  }

  resetSimulation() {
    if (!this.configuration) return;
    this.pauseSimulation();
    this.state = initialSimulationState(this.configuration);
    this.finished = this.initialDifference < 0.01;
    this.started = false;
    this.refreshSimulation();
  }

  refreshSimulation() {
    if (!this.configuration || !this.state) return;
    this.visual.update(this.configuration, this.state, this.running);
    this.readout.update(this.configuration, this.state, this.initialDifference);
    this.summary.update(this.configuration);
    this.updateControls();
  }

  updateControls() {
    this.controls?.setState({
      running: this.running,
      finished: this.finished,
      started: this.started,
      speed: this.speed,
    });
  }
}
