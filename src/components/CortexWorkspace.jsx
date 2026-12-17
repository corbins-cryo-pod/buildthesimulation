import CortexLaboratory from './CortexLaboratory.jsx';
import CortexReferences from './CortexReferences.jsx';
import '../styles/cortex-finite.css';
import '../styles/cortex-workspace.css';

export default function CortexWorkspace({ initialPopulation = false }) {
  return <div class="cx-desk" id="cortex">
    <CortexLaboratory initialPopulation={initialPopulation} />
    <CortexReferences />
  </div>;
}
