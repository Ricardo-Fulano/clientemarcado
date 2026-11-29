// A prévia do painel utiliza iframe same-origin. Não registra telemetria dessa navegação.
export function emPreviaInterna43(): boolean {
  if(typeof window==='undefined'||window.self===window.top)return false
  try { const parent=window.parent.location; return parent.origin===window.location.origin && (parent.pathname==='/painel'||parent.pathname.startsWith('/painel/')) } catch { return false }
}
