// Netlify Function (v2 syntax): POST /api/lead
// Thin wrapper; all logic lives in server/lead-handler.mjs.
// Settings: Site configuration > Environment variables (names in .env.example).
import {handleLead} from '../../server/lead-handler.mjs';

export default async (request, context) => handleLead(request, process.env, {ip: context?.ip || ''});

export const config = {path: '/api/lead'};
