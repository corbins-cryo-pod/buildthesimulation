import {atlas} from '../../lib/cell-atlas/catalog.mjs';
export function GET() { return Response.json(atlas().records); }
