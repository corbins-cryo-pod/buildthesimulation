// Vite and static hosts may deliver a .gz response either decoded or intact.
// Use the same transport as the validation workstation so the pinned model
// reader and numerical reference code always receive their original format.
import { cellAsset } from '../crystal-palace/validation/cell-asset.js';
import { loadActiveModel as loadOne, loadActiveModels as loadMany } from './model-library.js';

export { activeModelData } from './model-library.js';
export const loadActiveModel = (id, length, readAsset = cellAsset) => loadOne(id, length, readAsset);
export const loadActiveModels = (ids, length, readAsset = cellAsset) => loadMany(ids, length, readAsset);
