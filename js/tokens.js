// Jetons personnels : la clé que Siri et le widget présentent pour parler à l'appli.
// Le jeton est fabriqué ici, montré une seule fois, et n'est enregistré nulle part :
// Supabase ne reçoit que son empreinte.

import { listTokens, revokeTokens, saveToken } from './supabase.js';

const TOKEN_BYTES = 24; // impossible à deviner

const toHex = (bytes) => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

export function newToken() {
  return `qg_${toHex(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)))}`;
}

// Empreinte SHA-256. Les fonctions « capture » et « widget » font le même calcul.
export async function hashToken(token) {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}

// Crée un jeton et le renvoie. label : 'siri' ou 'widget'. L'ancien ne marche plus.
export async function createToken(label) {
  const token = newToken();
  const hash = await hashToken(token);
  await revokeTokens(label);
  await saveToken(label, hash);
  return token;
}

// Les jetons qui marchent en ce moment : { siri: '2026-12-27T…', widget: undefined }
export async function getActiveTokens() {
  const tokens = await listTokens();
  return Object.fromEntries(tokens.map(({ label, created_at }) => [label, created_at]));
}
