class SimulationControls extends HTMLElement {
  connectedCallback() {
    this.innerHTML = /* html */ `
      <div class="simulation-actions">
        <button class="button button-run" type="button" data-action="toggle">
          <span class="run-symbol" aria-hidden="true">▶</span>
          <span data-label>Iniciar simulação</span>
        </button>
        <button class="button button-quiet" type="button" data-action="reset">↺ Reiniciar</button>
        <span class="speed-label">Ritmo do tempo</span>
        <div class="speed-options" role="group" aria-label="Velocidade da simulação">
          ${[1, 10, 50, 100]
            .map(
              (speed) => /* html */ `
            <button type="button" class="speed-option${speed === 1 ? " is-active" : ""}" data-speed="${speed}" aria-label="${speed} vezes o ritmo normal" aria-pressed="${speed === 1}">
              ${speed}x
            </button>
          `,
            )
            .join("")}
        </div>
        <span class="simulation-status" role="status" aria-live="polite">Pronta para iniciar</span>
      </div>
    `;

    this.addEventListener("click", (event) => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action) {
        this.dispatchEvent(
          new CustomEvent(
            action === "toggle" ? "simulation-toggle" : "simulation-reset",
            {
              bubbles: true,
            },
          ),
        );
      }

      const speedButton = event.target.closest("[data-speed]");
      if (speedButton) {
        this.querySelectorAll("[data-speed]").forEach((button) => {
          const active = button === speedButton;
          button.classList.toggle("is-active", active);
          button.setAttribute("aria-pressed", String(active));
        });
        this.dispatchEvent(
          new CustomEvent("simulation-speed", {
            detail: { speed: Number(speedButton.dataset.speed) },
            bubbles: true,
          }),
        );
      }
    });
  }

  setState({ running, finished, started, speed }) {
    const button = this.querySelector("[data-action='toggle']");
    button.disabled = finished;
    this.querySelector("[data-label]").textContent = finished
      ? "Equilíbrio atingido"
      : running
        ? "Pausar simulação"
        : started
          ? "Continuar simulação"
          : "Iniciar simulação";
    this.querySelector(".run-symbol").textContent = running ? "Ⅱ" : "▶";
    this.querySelector(".simulation-status").textContent = finished
      ? "Os corpos atingiram o equilíbrio térmico."
      : running
        ? `Simulação ativa · ${speed}x`
        : started
          ? "Simulação pausada"
          : "Pronta para iniciar";
  }
}

customElements.define("simulation-controls", SimulationControls);
