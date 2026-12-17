import { BODY_MATERIALS, MATERIALS, getMaterial } from "../data/materials.js";
import { getThermalCapacity } from "../physics/heat.js";

class ExperimentSetup extends HTMLElement {
  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    this.render();
  }

  render() {
    this.innerHTML = /* html */ `
      <header class="setup-heading">
        <div>
          <p class="eyebrow">CONFIGURAÇÃO</p>
          <h3>Condução</h3>
          <p>Selecione os materiais e ajuste os parâmetros do ensaio.</p>
        </div>

        <span class="equation-chip">Φ = k A (Tₐ − Tᵦ) / L</span>
      </header>

      <form class="setup-form">
        <fieldset class="setup-group">
          <legend>Temperaturas iniciais</legend>
          <p class="section-guide">Temperatura inicial de cada corpo.</p>

          <div class="form-grid form-grid-two">
            ${this.numberField("temp-a", "Corpo A", 80, "°C", -100, 600, 1)}
            ${this.numberField("temp-b", "Corpo B", 20, "°C", -100, 600, 1)}
          </div>
        </fieldset>

        <fieldset class="setup-group material-appearance">
          <legend>Aparência dos corpos</legend>
          <p class="section-guide">A textura identifica o material; a cor indica a temperatura.</p>

          <div class="material-samples">
            <article class="material-sample">
              <div class="material-sample-heading">
                <strong>Corpo A</strong>
                <span id="sample-temperature-a">80 °C</span>
              </div>
              <material-swatch id="sample-surface-a"></material-swatch>
              <p id="sample-material-a">Cobre</p>
            </article>

            <article class="material-sample">
              <div class="material-sample-heading">
                <strong>Corpo B</strong>
                <span id="sample-temperature-b">20 °C</span>
              </div>
              <material-swatch id="sample-surface-b"></material-swatch>
              <p id="sample-material-b">Água</p>
            </article>
          </div>
        </fieldset>

        <fieldset class="setup-group">
          <legend>Corpos e capacidade térmica</legend>
          <p class="section-guide">Material e massa de cada corpo.</p>

          <div class="form-grid form-grid-two">
            ${this.materialField("body-material-a", "Material do corpo A", "copper", BODY_MATERIALS)}
            ${this.materialField("body-material-b", "Material do corpo B", "water", BODY_MATERIALS)}
            ${this.numberField("mass-a", "Massa do corpo A", 0.5, "kg", 0.1, 1000, 0.1)}
            ${this.numberField("mass-b", "Massa do corpo B", 0.5, "kg", 0.1, 1000, 0.1)}
          </div>

          <div class="capacity-summary">
            <span>Capacidade A · <i>C = mc</i> <strong id="capacity-a">—</strong></span>
            <span>Capacidade B · <i>C = mc</i> <strong id="capacity-b">—</strong></span>
          </div>
        </fieldset>

        <fieldset class="setup-group">
          <legend>Ponte de condução</legend>
          <p class="section-guide">Material, área de contato e comprimento da ponte.</p>

          <div class="form-grid form-grid-two">
            ${this.numberField("area", "Área de troca", 0.2, "m²", 0.01, 1, 0.01)}
            ${this.conductionMaterialField()}
          </div>
        </fieldset>

          <div class="step-actions setup-actions">
            <button class="button button-primary" type="submit">
              Iniciar simulação
            </button>
          </div>
      </form>
    `;

    const form = this.querySelector("form");

    form.addEventListener("input", () => {
      this.updateCapacities();
      this.updateMaterialSamples();
      this.updatePreparedSimulation();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!form.reportValidity()) return;

      this.dispatchEvent(
        new CustomEvent("setup-complete", {
          detail: { configuration: this.readConfiguration() },
          bubbles: true,
        }),
      );
    });

    this.updateCapacities();
    this.updateMaterialSamples();
  }

  numberField(id, label, value, unit, min, max, step) {
    return /* html */ `
      <label class="form-field" for="${id}">
        <span>${label}</span>

        <span class="number-control">
          <input
            id="${id}"
            name="${id}"
            type="number"
            value="${value}"
            min="${min}"
            max="${max}"
            step="${step}"
            required
          />
          <span>${unit}</span>
        </span>
      </label>
    `;
  }

  materialField(id, label, selectedId, materials) {
    return /* html */ `
      <label class="form-field" for="${id}">
        <span>${label}</span>

        <select id="${id}" name="${id}" required>
          ${materials
            .map(
              ({ id: value, name, specificHeat }) => /* html */ `
                <option value="${value}" ${value === selectedId ? "selected" : ""}>
                  ${name} · c = ${specificHeat} J/(kg·K)
                </option>
              `,
            )
            .join("")}
        </select>
      </label>
    `;
  }

  conductionMaterialField() {
    return /* html */ `
        <label class="form-field" for="link-material">
          <span>Material da ponte</span>

          <select id="link-material" name="link-material" required>
            ${MATERIALS.map(
              ({ id, name, conductivity }) => /* html */ `
                <option value="${id}" ${id === "steel" ? "selected" : ""}>
                  ${name} · k = ${conductivity} W/(m·K)
                </option>
              `,
            ).join("")}
          </select>
        </label>

        ${this.numberField("thickness", "Comprimento do caminho", 10, "cm", 2, 100, 0.5)}
      `;
  }

  updateCapacities() {
    const massA = this.querySelector("#mass-a");
    const massB = this.querySelector("#mass-b");

    if (!massA || !massB) return;

    const capacityA = this.querySelector("#capacity-a");
    const capacityB = this.querySelector("#capacity-b");

    if (!massA.validity.valid || !massB.validity.valid) {
      capacityA.textContent = "—";
      capacityB.textContent = "—";
      return;
    }

    const materialA = getMaterial(this.querySelector("#body-material-a").value);
    const materialB = getMaterial(this.querySelector("#body-material-b").value);

    capacityA.textContent = `${format(
      getThermalCapacity(massA.valueAsNumber, materialA.specificHeat),
    )} J/K`;

    capacityB.textContent = `${format(
      getThermalCapacity(massB.valueAsNumber, materialB.specificHeat),
    )} J/K`;
  }

  readConfiguration() {
    const materialA = getMaterial(this.querySelector("#body-material-a").value);
    const materialB = getMaterial(this.querySelector("#body-material-b").value);

    const massA = this.querySelector("#mass-a").valueAsNumber;
    const massB = this.querySelector("#mass-b").valueAsNumber;

    const configuration = {
      initialTemperatureA: this.querySelector("#temp-a").valueAsNumber,
      initialTemperatureB: this.querySelector("#temp-b").valueAsNumber,

      area: this.querySelector("#area").valueAsNumber,

      massA,
      massB,

      capacityA: getThermalCapacity(massA, materialA.specificHeat),
      capacityB: getThermalCapacity(massB, materialB.specificHeat),

      materialA,
      materialB,
    };

    configuration.linkMaterial = getMaterial(
      this.querySelector("#link-material").value,
    );
    configuration.conductivity = configuration.linkMaterial.conductivity;
    configuration.thickness =
      this.querySelector("#thickness").valueAsNumber / 100;

    return configuration;
  }

  updatePreparedSimulation() {
    const form = this.querySelector("form");
    if (!form.checkValidity()) {
      this.dispatchEvent(new CustomEvent("setup-invalid", { bubbles: true }));
      return;
    }

    const configuration = this.readConfiguration();
    this.dispatchEvent(
      new CustomEvent("setup-change", {
        detail: { configuration },
        bubbles: true,
      }),
    );
  }

  updateMaterialSamples() {
    for (const [body, suffix] of [
      ["a", "A"],
      ["b", "B"],
    ]) {
      const material = getMaterial(
        this.querySelector(`#body-material-${body}`).value,
      );
      const temperatureInput = this.querySelector(`#temp-${body}`);
      const temperature = temperatureInput.validity.valid
        ? temperatureInput.valueAsNumber
        : null;
      this.querySelector(`#sample-temperature-${body}`).textContent =
        temperature === null ? "— °C" : `${format(temperature)} °C`;
      const displayName = this.querySelector(`#sample-surface-${body}`).update(
        material,
        temperature,
        `Corpo ${suffix}`,
      );
      this.querySelector(`#sample-material-${body}`).textContent = displayName;
    }
  }
}

function format(value) {
  return new Intl.NumberFormat("pt-BR", {
    maximumSignificantDigits: 4,
  }).format(value);
}

customElements.define("experiment-setup", ExperimentSetup);
