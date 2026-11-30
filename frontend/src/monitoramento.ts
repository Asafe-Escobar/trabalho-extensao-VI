export interface RotaMonitorada {
  metodo: string;
  caminho: string;
  descricao: string;
  testar: boolean;
}
export interface ResultadoRota {
  estado: "ok" | "protegido" | "erro";
  codigo: number | null;
  ms: number;
  detalhe: string;
  dados?: unknown;
}
// Somente consultas conhecidas. POST/PATCH e caminhos com IDs nunca sao disparados.
const LEITURAS = new Set([
  "/api/health", "/api/status", "/api/revgas/status", "/api/handoffs", "/api/leads",
  "/api/metricas", "/api/vendas-revgas", "/api/automacoes/pedidos-entregues",
  "/api/v1/produtos", "/api/v1/vendas", "/api/v1/status",
]);
export function listarRotas(schema: { paths?: Record<string, Record<string, { summary?: string }>> }): RotaMonitorada[] {
  const metodos = new Set(["get", "post", "put", "patch", "delete", "head", "options"]);
  return Object.entries(schema.paths ?? {}).filter(([p]) => p.startsWith("/api/"))
    .flatMap(([caminho, operacoes]) => Object.entries(operacoes).filter(([m]) => metodos.has(m)).map(([m, op]) => ({
      metodo: m.toUpperCase(), caminho, descricao: op.summary ?? "Operacao da API",
      testar: m === "get" && LEITURAS.has(caminho),
    }))).sort((a, b) => a.caminho.localeCompare(b.caminho) || a.metodo.localeCompare(b.metodo));
}
export function chaveRota(r: RotaMonitorada) { return `${r.metodo} ${r.caminho}`; }

export async function checarRota(base: string, rota: RotaMonitorada, signal: AbortSignal, timeout = 8000): Promise<ResultadoRota> {
  if (!rota.testar || rota.metodo !== "GET" || !LEITURAS.has(rota.caminho)) throw new Error("Operacao fora da lista de consultas permitidas.");
  const controller = new AbortController();
  const cancelar = () => controller.abort();
  signal.addEventListener("abort", cancelar, { once: true });
  if (signal.aborted) controller.abort();
  const timer = setTimeout(cancelar, timeout);
  const inicio = performance.now();
  try {
    const resposta = await fetch(`${base}${rota.caminho}`, { method: "GET", signal: controller.signal, cache: "no-store" });
    const dados = rota.caminho === "/api/status" && resposta.ok ? await resposta.json() : undefined;
    if (rota.caminho !== "/api/status") await resposta.body?.cancel();
    const protegido = resposta.status === 401 || resposta.status === 403;
    return { codigo: resposta.status, ms: Math.round(performance.now() - inicio),
      estado: resposta.ok ? "ok" : protegido ? "protegido" : "erro",
      detalhe: resposta.ok ? "Consulta respondeu com sucesso." : protegido ? "A rota respondeu, mas exige credencial. Seu funcionamento interno nao foi verificado." : "A rota devolveu uma resposta de erro.", dados };
  } catch {
    return { estado: "erro", codigo: null, ms: Math.round(performance.now() - inicio), detalhe: controller.signal.aborted ? "Verificacao cancelada ou tempo limite de 8 segundos excedido." : "Sem resposta: verifique o backend, a rede ou o CORS." };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancelar);
  }
}
