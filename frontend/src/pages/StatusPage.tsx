import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL, USE_MOCK } from "../api";
import { checarRota, chaveRota, listarRotas, type ResultadoRota, type RotaMonitorada } from "../monitoramento";

interface Servico { estado: string; detalhe: string; modo?: string }
interface Diagnostico { ok: boolean; verificado_em: string; servicos: Record<string, Servico> }
const NOMES: Record<string, string> = { api: "API / servidor", banco: "Banco de dados", rag: "Base de conhecimento (RAG)", ia: "Inteligencia artificial", revgas: "ERP RevGas", nutricao: "Automacao de leads", handoff: "Notificacao de atendimento" };
const ESTADOS: Record<string, string> = { ok: "Funcionando", erro: "Falha", demo: "Demonstracao", configurado: "Configurado, sem teste externo", desativado: "Desativado", aguardando: "Aguardando" };
const HTTP = [["200", "Consulta processada"], ["201", "Venda criada, inclusive simulada"], ["400", "Consulta SQL ou solicitacao rejeitada"], ["401 / 403", "Acesso protegido ou negado"], ["404", "Recurso nao encontrado"], ["409", "Produto indisponivel ou estoque insuficiente"], ["422", "Dados invalidos ou incompletos"], ["500", "Falha interna inesperada"], ["502", "Erro de comunicacao com o ERP"]];

export default function StatusPage() {
  const [rotas, setRotas] = useState<RotaMonitorada[]>([]);
  const [resultados, setResultados] = useState<Record<string, ResultadoRota>>({});
  const [diagnostico, setDiagnostico] = useState<Diagnostico | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [automatico, setAutomatico] = useState(true);
  const [ultima, setUltima] = useState<Date | null>(null);
  const [filtro, setFiltro] = useState("todas");
  const controle = useRef<AbortController | null>(null);
  const atualizar = useCallback(async () => {
    if (controle.current) return;
    const ac = new AbortController();
    controle.current = ac;
    setOcupado(true); setErro(""); setDiagnostico(null); setResultados({});
    try {
      const timer = setTimeout(() => ac.abort(), 12000);
      let schema;
      try {
        const resposta = await fetch(`${API_URL}/openapi.json`, { signal: ac.signal, cache: "no-store" });
        if (!resposta.ok) throw new Error(`A API respondeu HTTP ${resposta.status} ao carregar suas rotas.`);
        schema = await resposta.json();
      } finally { clearTimeout(timer); }
      if (ac.signal.aborted) return;
      const lista = listarRotas(schema);
      setRotas(lista);
      if (!lista.length) throw new Error("A API respondeu, mas nao informou rotas para monitorar.");
      const fila = lista.filter((r) => r.testar);
      // Quatro consultas por vez, sem criar vendas/conversas nem chamar o modelo.
      await Promise.all(Array.from({ length: Math.min(4, fila.length) }, async () => {
        while (fila.length && !ac.signal.aborted) {
          const rota = fila.shift()!;
          const resultado = await checarRota(API_URL, rota, ac.signal);
          if (ac.signal.aborted) return;
          setResultados((prev) => ({ ...prev, [chaveRota(rota)]: resultado }));
          if (rota.caminho === "/api/status" && resultado.dados) setDiagnostico(resultado.dados as Diagnostico);
        }
      }));
      if (!ac.signal.aborted) setUltima(new Date());
    } catch (e) {
      if (controle.current === ac) { setRotas([]); setErro(ac.signal.aborted ? "O backend nao respondeu dentro do tempo limite." : e instanceof Error ? e.message : "Nao foi possivel consultar a API. Confira se o backend esta rodando."); }
    } finally {
      if (controle.current === ac) { controle.current = null; setOcupado(false); }
    }
  }, []);
  useEffect(() => { void atualizar(); return () => { const ac = controle.current; controle.current = null; ac?.abort(); }; }, [atualizar]);
  useEffect(() => { if (!automatico) return; const timer = setInterval(() => void atualizar(), 15000); return () => clearInterval(timer); }, [automatico, atualizar]);

  const valores = Object.values(resultados);
  const falhas = valores.filter((r) => r.estado === "erro").length;
  const protegidas = valores.filter((r) => r.estado === "protegido").length;
  const testaveis = rotas.filter((r) => r.testar).length;
  const visiveis = rotas.filter((r) => filtro === "todas" || (filtro === "sem-teste" ? !r.testar : resultados[chaveRota(r)]?.estado === filtro));
  const resumo = ocupado ? "Verificando a API..." : erro ? "API sem verificacao disponivel" : falhas || diagnostico?.ok === false ? "Atencao: ha falhas na verificacao" : "Consultas verificadas; confira as integracoes abaixo";

  return <div className="status-page">
    <div className="status-heading"><div><p className="status-eyebrow">MONITORAMENTO AO VIVO</p><h1>Status da API</h1><p>Veja o que respondeu agora, o que esta em demonstracao e o que ainda precisa ser configurado.</p></div>
      <button className="btn btn-pri" disabled={ocupado} onClick={() => void atualizar()}>{ocupado ? "Verificando..." : "Verificar agora"}</button></div>
    <div className={`status-resumo ${erro || falhas || diagnostico?.ok === false ? "tem-falha" : ""}`} role="status" aria-live="polite"><strong>{resumo}</strong><span>{ultima ? `Ultima rodada concluida: ${ultima.toLocaleTimeString("pt-BR")}` : "Aguardando primeira rodada"}</span></div>
    <div className="status-controles"><label><input type="checkbox" checked={automatico} onChange={(e) => setAutomatico(e.target.checked)} /> Atualizar a cada 15 segundos</label><span>Consultando: <code>{API_URL}</code></span><a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">Abrir documentacao da API</a></div>
    {USE_MOCK && <p className="aviso">A interface esta no mock do navegador. Este painel verifica o backend real no endereco acima; nao simula disponibilidade.</p>}
    {erro && <p className="erro" role="alert">{erro} As verificacoes anteriores nao representam o estado atual. Tente Verificar agora.</p>}
    <div className="status-kpis"><div className="card"><span>Consultas respondendo</span><strong>{valores.filter((r) => r.estado === "ok").length}/{testaveis}</strong></div><div className="card"><span>Com falha</span><strong>{falhas}</strong></div><div className="card"><span>Exigem credencial</span><strong>{protegidas}</strong></div><div className="card"><span>Rotas catalogadas</span><strong>{rotas.length}</strong></div></div>
    <section aria-labelledby="servicos-titulo"><h2 id="servicos-titulo">Servicos e integracoes</h2><p>Banco e indice sao verificados localmente. IA, ERP e webhooks mostram a configuracao; isso nao comprova conexao externa.</p>
      <div className="status-servicos">{Object.entries(NOMES).map(([id, nome]) => { const s = diagnostico?.servicos[id]; return <article className="card" key={id}><h3>{nome}</h3><span className={`status-badge estado-${s?.estado ?? "aguardando"}`}>{s ? ESTADOS[s.estado] ?? s.estado : ocupado ? "Verificando" : "Nao verificado"}</span><p>{s?.detalhe ?? "Sem diagnostico atual do backend."}</p>{s?.modo && <code>Modo: {s.modo}</code>}</article>; })}</div></section>
    <section className="card"><div className="status-heading"><div><h2>Rotas da API</h2><p>Inventario carregado da propria API. Apenas consultas GET conhecidas sao executadas.</p></div><label>Mostrar <select value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="todas">Todas</option><option value="erro">Com falha</option><option value="protegido">Protegidas</option><option value="sem-teste">Sem teste automatico</option></select></label></div>
      <div className="tabela-wrap"><table className="status-table"><thead><tr><th>Metodo e rota</th><th>Resultado atual</th><th>HTTP</th><th>Tempo</th><th>O que significa</th></tr></thead><tbody>{visiveis.map((r) => { const res = resultados[chaveRota(r)]; return <tr key={chaveRota(r)}><td><span className="status-metodo">{r.metodo}</span> <code>{r.caminho}</code><small>{r.descricao}</small></td><td><span className={`status-badge estado-${res?.estado ?? "aguardando"}`}>{res ? res.estado === "ok" ? "Respondeu" : res.estado === "protegido" ? "Protegida" : "Falha" : r.testar && ocupado ? "Verificando" : "Nao executada"}</span></td><td>{res?.codigo ?? "—"}</td><td>{res ? `${res.ms} ms` : "—"}</td><td>{res?.detalhe ?? (r.testar ? "Aguardando verificacao." : r.metodo === "GET" ? "Exige um identificador ou contexto especifico; nao testada automaticamente." : "Pode criar ou alterar dados. Use a documentacao para testar manualmente.")}</td></tr>; })}</tbody></table></div>
      {!visiveis.length && <p>{ocupado ? "Carregando as rotas..." : "Nenhuma rota disponivel para este filtro."}</p>}
    </section>
    <details className="card"><summary>Entenda os codigos HTTP e os estados de negocio</summary><div className="status-legendas"><table className="status-table"><thead><tr><th>HTTP</th><th>Significado</th></tr></thead><tbody>{HTTP.map(([cod, texto]) => <tr key={cod}><td><strong>{cod}</strong></td><td>{texto}</td></tr>)}</tbody></table><div><h3>Uma resposta HTTP 200 nao confirma uma venda real</h3><p><strong>DRYRUN:</strong> venda simulada. <strong>ENVIADA:</strong> enviada ao ERP. <strong>ERRO:</strong> falha no registro.</p><p><strong>Conversa:</strong> bot, humano ou encerrada. <strong>Atendimento:</strong> pendente, em atendimento ou resolvido.</p><p><strong>Lead:</strong> novo, qualificado, proposta, ganho ou perdido.</p><p><strong>Pedido:</strong> aguardando pagamento, pago, separacao, enviado, entregue ou cancelado.</p><p>Operacoes sem teste automatico nao devem ser apresentadas como funcionando. A consulta de status nao envia mensagens nem registra vendas.</p></div></div></details>
  </div>;
}
