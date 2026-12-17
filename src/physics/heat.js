export function calculateHeatRate(configuration, temperatureA, temperatureB) {
  const area = requirePositive("área", configuration.area);
  const conductivity = requirePositive(
    "condutividade",
    configuration.conductivity,
  );
  const thickness = requirePositive("espessura", configuration.thickness);
  return (conductivity * area * (temperatureA - temperatureB)) / thickness;
}

export function stepThermalExchange(configuration, state, elapsedSeconds) {
  requirePositive("intervalo de tempo", elapsedSeconds);
  const capacityA = requirePositive(
    "capacidade térmica do corpo A",
    configuration.capacityA,
  );
  const capacityB = requirePositive(
    "capacidade térmica do corpo B",
    configuration.capacityB,
  );
  let remaining = elapsedSeconds;
  let temperatureA = state.temperatureA;
  let temperatureB = state.temperatureB;
  let energyTransferred = 0;
  let elapsed = 0;
  let iterations = 0;

  while (remaining > 0) {
    const heatRate = calculateHeatRate(
      configuration,
      temperatureA,
      temperatureB,
    );
    if (heatRate === 0 || Math.abs(temperatureA - temperatureB) < 1e-8) break;

    const conductance = Math.abs(heatRate / (temperatureA - temperatureB));
    const timeConstant = 1 / (conductance * (1 / capacityA + 1 / capacityB));
    const timeStep = Math.min(remaining, timeConstant * 0.2);
    const transferred = heatRate * timeStep;

    temperatureA -= transferred / capacityA;
    temperatureB += transferred / capacityB;
    energyTransferred += transferred;
    elapsed += timeStep;
    remaining -= timeStep;

    iterations += 1;
    if (iterations > 10000) {
      throw new RangeError(
        "O passo de tempo é pequeno demais para esta configuração.",
      );
    }
  }

  return {
    temperatureA,
    temperatureB,
    energyTransferred: state.energyTransferred + energyTransferred,
    elapsedSeconds: state.elapsedSeconds + elapsed,
    heatRate: calculateHeatRate(configuration, temperatureA, temperatureB),
  };
}

export function initialSimulationState(configuration) {
  return {
    temperatureA: configuration.initialTemperatureA,
    temperatureB: configuration.initialTemperatureB,
    energyTransferred: 0,
    elapsedSeconds: 0,
    heatRate: calculateHeatRate(
      configuration,
      configuration.initialTemperatureA,
      configuration.initialTemperatureB,
    ),
  };
}

export function getThermalCapacity(mass, specificHeat) {
  return (
    requirePositive("massa", mass) *
    requirePositive("calor específico", specificHeat)
  );
}

function requirePositive(name, value) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} deve ser maior que zero.`);
  }
  return value;
}
