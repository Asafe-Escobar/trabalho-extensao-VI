import assert from "node:assert/strict";
import { checarRota, listarRotas } from "../src/monitoramento";

const rotas = listarRotas({ paths: {
  "/api/health": { get: { summary: "Saude" } },
  "/api/chat": { post: { summary: "Chat" } },
  "/api/conversas/{id}": { get: { summary: "Conversa" }, delete: {} },
  "/api/admin/novo-endpoint": { get: {} },
  "/": { get: {} },
} });
assert.equal(rotas.length, 5);
assert.deepEqual(rotas.filter((r) => r.testar).map((r) => r.caminho), ["/api/health"]);
let chamadas = 0;
globalThis.fetch = async () => { chamadas++; return new Response(null, { status: 200 }); };
const signal = new AbortController().signal;
for (const rota of rotas.filter((r) => !r.testar)) {
  await assert.rejects(() => checarRota("http://local", rota, signal));
}
assert.equal(chamadas, 0, "monitoramento nao deve executar escritas nem rotas desconhecidas");
const saude = rotas.find((r) => r.testar)!;
assert.equal((await checarRota("http://local", saude, signal)).estado, "ok");
globalThis.fetch = async () => new Response(null, { status: 401 });
const protegido = await checarRota("http://local", saude, signal);
assert.equal(protegido.estado, "protegido"); assert.equal(protegido.codigo, 401);
globalThis.fetch = async () => new Response(null, { status: 503 });
assert.equal((await checarRota("http://local", saude, signal)).estado, "erro");
globalThis.fetch = async () => { throw new Error("offline"); };
assert.equal((await checarRota("http://local", saude, signal)).codigo, null);
globalThis.fetch = async (_url, options) => new Promise((_resolve, reject) => {
  options!.signal!.addEventListener("abort", () => reject(new Error("abort")), { once: true });
});
assert.equal((await checarRota("http://local", saude, signal, 5)).estado, "erro");
console.log("Monitoramento: inventario, consultas seguras, HTTP 200/401/503, falha de rede e timeout verificados.");
