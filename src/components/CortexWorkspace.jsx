import CortexLaboratory from './CortexLaboratory.jsx';
import CortexReferences from './CortexReferences.jsx';
import '../styles/cortex-finite.css';
import '../styles/cortex-workspace.css';

export default function CortexWorkspace({ initialPopulation = false, children }) {
  return <div class="cx-desk" id="cortex">
    <CortexLaboratory initialPopulation={initialPopulation}>{children}</CortexLaboratory>
    <CortexReferences />
  </div>;
}
