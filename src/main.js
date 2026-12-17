import "./components/ExperimentSetup.js";
import "./components/ExperimentSummary.js";
import "./components/HeatLabApp.js";
import "./components/SimulationControls.js";
import "./components/SimulationReadout.js";
import "./components/SimulationVisual.js";

import { HeatLabApp } from "./components/HeatLabApp.js";

customElements.define("heat-lab-app", HeatLabApp);
