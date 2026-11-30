import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api, USE_MOCK } from "../api";

const GUIAS = {
  "/status": {
    titulo: "Como apresentar o status da API",
    passos: ["Clique em Verificar agora para consultar os servicos.", "Veja os cartoes: funcionando, demonstracao, configurado ou desativado.", "Confira HTTP e tempo de resposta de cada consulta; abra a legenda para explicar os codigos."],
    dica: "O painel consulta sem criar pedidos ou mensagens. Uma integracao configurada ainda precisa de teste externo; rotas de escrita aparecem no inventario, mas nao sao executadas automaticamente.",
  },
  "/": {
    titulo: "Como fazer um pedido",
    passos: ["Diga o produto e a quantidade: Quero 1 botijão de 13.", "Informe se tem botijão vazio, endereço e pagamento.", "Confira o resumo e só então responda Sim para confirmar."],
    dica: "O painel Por dentro do bot explica como a mensagem foi interpretada. Clique em uma resposta para inspecioná-la. Para começar de novo, use Nova conversa.",
  },
  "/atendente": {
    titulo: "Como atender uma conversa",
    passos: ["No chat do cliente, envie Quero falar com um atendente.", "Aqui, selecione a conversa pendente e clique em Assumir.", "Leia o resumo, responda ao cliente e use Resolver quando terminar."],
    dica: "Handoff significa transferência para uma pessoa. A resposta aparece no chat do cliente; você pode deixá-lo aberto em outra aba. Casos urgentes ficam destacados na fila.",
  },
  "/gestor": {
    titulo: "Como acompanhar os resultados",
    passos: ["Veja os totais de conversas, vendas e pedidos de atendimento humano.", "Acompanhe os leads: pessoas ou empresas interessadas em comprar.", "No campo de perguntas, experimente Faturamento por filial em 2026."],
    dica: "Lead é uma oportunidade de venda; score é a pontuação de interesse; funil mostra a etapa da negociação. Text-to-SQL transforma sua pergunta em uma consulta de leitura. Os registros iniciais são demonstrativos.",
  },
};

export default function GuiaUso() {
  const { pathname } = useLocation();
  const guia = GUIAS[pathname as keyof typeof GUIAS] ?? GUIAS["/"];
  const [modo, setModo] = useState<string | null>(USE_MOCK ? "mock" : null);
  const [vendas, setVendas] = useState<string | null>(USE_MOCK ? "offline" : null);
  useEffect(() => {
    let ativo = true;
    api.health().then((h) => ativo && setModo(h.modo_llm)).catch(() => {});
    api.revgasStatus().then((s) => ativo && setVendas(s.modo)).catch(() => {});
    return () => { ativo = false; };
  }, []);
  return (
    <aside className="guia-uso" aria-label="Guia de uso">
      {modo === "mock" && <p className="guia-aviso"><strong>Demonstração com respostas por regras.</strong> Este assistente é especializado na Flow Gás; perguntas genéricas podem não ser compreendidas. Comece pelos exemplos do chat.</p>}
      {vendas && vendas !== "real" && <p className="guia-vendas">Vendas simuladas: os pedidos ficam na demonstração e não são enviados ao ERP da empresa.</p>}
      <details key={pathname}>
        <summary>{guia.titulo} — abrir passo a passo</summary>
        <ol>{guia.passos.map((p) => <li key={p}>{p}</li>)}</ol>
        <p>{guia.dica}</p>
        <p><strong>Pitch de 5 minutos:</strong> 1 min para o problema, 2 min para o pedido, 1 min para atendimento e gestão e 1 min para benefícios e próximos passos.</p>
      </details>
    </aside>
  );
}
