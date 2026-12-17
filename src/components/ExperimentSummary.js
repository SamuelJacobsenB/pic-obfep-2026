class ExperimentSummary extends HTMLElement {
  connectedCallback() {
    this.innerHTML = /* html */ `
      <section class="experiment-summary" aria-labelledby="conditions-title">
        <div class="summary-heading">
          <h3 id="conditions-title">Condições do experimento</h3>
        </div>
        <dl class="summary-grid"></dl>
      </section>
    `;
  }

  update(configuration) {
    const body = (label, material, mass, temperature, capacity) => ({
      label,
      value: material.name,
      detail: `Temperatura inicial: ${format(temperature)} °C · Massa: ${format(mass)} kg`,
      extra: `Calor específico c = ${format(material.specificHeat)} J/(kg·K) · Capacidade térmica C = ${format(capacity)} J/K`,
    });

    const transfer = {
      label: "Ponte de condução",
      value: `${configuration.linkMaterial.name} · k = ${format(configuration.conductivity)} W/(m·K)`,
      detail: `Área: ${format(configuration.area)} m² · Comprimento: ${format(configuration.thickness * 100)} cm.`,
    };
    const items = [
      body(
        "Corpo A",
        configuration.materialA,
        configuration.massA,
        configuration.initialTemperatureA,
        configuration.capacityA,
      ),
      body(
        "Corpo B",
        configuration.materialB,
        configuration.massB,
        configuration.initialTemperatureB,
        configuration.capacityB,
      ),
      {
        label: "Área de troca",
        value: `${format(configuration.area)} m²`,
        detail: "Área usada no modelo de transferência.",
      },
      transfer,
    ];

    this.querySelector(".summary-grid").innerHTML = items
      .map(
        ({ label, value, detail, extra }) => /* html */ `
          <div class="summary-item">
            <dt>${label}</dt>
            <dd>
              <strong>${value}</strong>
              <span>${detail}</span>
              ${extra ? `<span>${extra}</span>` : ""}
            </dd>
          </div>
        `,
      )
      .join("");
  }
}

function format(value) {
  return new Intl.NumberFormat("pt-BR", { maximumSignificantDigits: 4 }).format(
    value,
  );
}

customElements.define("experiment-summary", ExperimentSummary);
