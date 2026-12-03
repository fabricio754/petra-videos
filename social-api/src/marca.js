// Marca activa de cada pedido: «sp» (Soy Petra, por defecto) o «inm» (Petra Inmobiliaria).
// Muralla: cada marca tiene su endpoint MCP, sus tokens y su Página. Una marca nunca lee los tokens de la otra.
import { AsyncLocalStorage } from "node:async_hooks";

const als = new AsyncLocalStorage();

export const MARCAS = {
  sp: { id: "sp", nombre: "Soy Petra", pagina: () => process.env.META_PAGE_ID || null, patron: /soy petra/i },
  inm: { id: "inm", nombre: "Petra Inmobiliaria", pagina: () => process.env.META_PAGE_ID_INM || "1383356251536262", patron: /petra inmobiliaria/i },
};

export function conMarca(id, fn) {
  if (!MARCAS[id]) throw new Error(`Marca desconocida: ${id}`);
  return als.run(MARCAS[id], fn);
}

export function marca() {
  return als.getStore() ?? MARCAS.sp;
}

// Clave de token en la tabla: SP usa las claves de siempre («google», «meta»); INM usa «inm:google», «inm:meta».
export function clave(provider) {
  const m = marca();
  return m.id === "sp" ? provider : `${m.id}:${provider}`;
}
