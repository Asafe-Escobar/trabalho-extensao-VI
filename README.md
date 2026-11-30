# Flow Assistente — guia para rodar e apresentar

Um assistente de vendas para a **Flow Gás e Água**. O cliente conversa, monta seu pedido e pode pedir ajuda de uma pessoa. O atendente recebe a conversa com um resumo; o gestor acompanha vendas e oportunidades comerciais.

## Quero abrir agora no Windows

### 1. Instale os pré-requisitos (uma única vez)

- **Python 3.12:** baixe em https://www.python.org/downloads/ e marque **Add Python to PATH** no instalador.
- **Node.js 22 ou superior:** baixe em https://nodejs.org/ (inclui o npm).
- Feche e reabra o terminal depois de instalar.

Para conferir: `py -3.12 --version` e `node --version`. Se usa `uv`, o iniciador também consegue preparar o ambiente Python por ele.

### 2. Baixe este projeto

No GitHub, clique em **Code → Download ZIP** e extraia o arquivo. Não execute de dentro do ZIP.

Se já usa Git:

```powershell
git clone https://github.com/Asafe-Escobar/trabalho-extensao-VI.git
cd trabalho-extensao-VI
```

### 3. Dê dois cliques em `iniciar.cmd`

Ele prepara o ambiente Python, instala as dependências, compila a interface e inicia os dois servidores. Ao terminar, abre **http://127.0.0.1:5173** no navegador.

**A primeira execução precisa de internet** para baixar as dependências e pode demorar alguns minutos. As próximas também conferem as dependências. O chat da demonstração não usa uma API externa de IA.

**Mantenha a janela do iniciador aberta.** Para encerrar, pressione **Ctrl+C** nela. Não é necessário abrir dois terminais, editar `.env` nem informar chaves de API.

Alternativa pelo terminal, dentro da pasta do projeto:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\iniciar.ps1
```

Essa opção de execução vale somente para esse processo, sem mudar a política permanente do Windows.

## O que esse botão inicia?

| Componente | Endereço | Para que serve |
|---|---|---|
| Chat | http://127.0.0.1:5173/ | Fazer pedidos e tirar dúvidas |
| Atendente | http://127.0.0.1:5173/atendente | Assumir e responder conversas |
| Gestor | http://127.0.0.1:5173/gestor | Ver métricas, leads e consultas |
| Status da API | http://127.0.0.1:5173/status | Monitoramento ao vivo dos serviços e rotas |
| API | http://127.0.0.1:8000/docs | Explorar as rotas do backend |

O iniciador usa **respostas por regras (`mock`)**, **ERP offline** e um banco demonstrativo separado em `backend/data/demo.db`. Não modifica o `.env`, não envia vendas à empresa e não ativa os webhooks de mensagens. Os dados ficam disponíveis entre reinicializações.

O endereço é local: funciona no computador que iniciou o projeto. Para apresentar ao grupo remotamente, compartilhe a tela. Ele não é um link público.

## Como usar cada tela

### Status da API: confira tudo antes de apresentar

Abra **Status da API** no menu superior ou acesse `/status`. O painel atualiza a cada 15 segundos e também tem o botão **Verificar agora**. Exibe o diagnóstico local de API, banco e índice de conhecimento, os modos da IA e do ERP e a configuração das automações.

A tabela carrega todas as rotas publicadas em `/openapi.json`, com método e descrição. Consultas GET conhecidas são verificadas com código HTTP e tempo de resposta. Operações que criam/alteram dados e consultas que exigem um ID aparecem como **não executadas**. Respostas 401/403 aparecem como **protegidas**, sem afirmar que a operação interna está funcionando. O painel não solicita vendas nem envia mensagens.

**Configurado não significa conectado:** não são feitas chamadas de teste ao Claude, ERP ou webhooks. Abra a legenda do painel para explicar códigos HTTP e estados de negócio durante o pitch. A interface mock também consulta o backend real nesta tela; se ele estiver desligado, a falha é exibida.

### Chat do cliente: faça um pedido

1. Clique em **Nova conversa**.
2. Envie: **Quero 1 botijão de 13**.
3. Quando ele perguntar sobre a troca, responda **Tenho o botijão vazio**.
4. Informe um endereço fictício: **Rua das Flores, 100, Centro, Teresina**.
5. Escolha **Pix**. Em dinheiro, informe também se precisa de troco.
6. Confira produtos, endereço e total no resumo. Só então responda **Sim**.
7. O pedido recebe um número local de demonstração. **Nenhuma entrega real é solicitada.**

O painel **Por dentro do bot** explica a intenção identificada, os dados extraídos e as ferramentas usadas. Clique em uma resposta para ver a análise daquela mensagem. Use exemplos fictícios durante a apresentação.

### Atendente: mostre a transferência para uma pessoa

1. No chat, envie **Quero falar com um atendente**.
2. Abra **Atendente** em outra aba e selecione a conversa pendente.
3. Clique em **Assumir**, leia o resumo e envie uma resposta.
4. Volte ao chat do cliente: a resposta do atendente aparece ali.
5. Ao terminar, clique em **Resolver**. O cliente pode voltar a falar com o bot.

### Gestor: explique os indicadores

- **Conversas:** atendimentos iniciados.
- **Handoffs:** conversas transferidas para uma pessoa.
- **Lead:** pessoa ou empresa interessada em comprar.
- **Score:** pontuação que ajuda a priorizar oportunidades.
- **Funil:** etapas da negociação, de novo contato a venda ganha ou perdida.
- **Text-to-SQL:** transforma uma pergunta em uma consulta de leitura do banco.

Experimente **Faturamento por filial em 2026** no campo de perguntas. Os números iniciais são dados de exemplo; não representam o resultado da apresentação nem o faturamento atual da empresa.

## Por que ele às vezes responde algo que não tem relação?

Na demonstração, o assistente interpreta **palavras e padrões**, sem um modelo de linguagem conectado. Ele é especializado em gás, água e atendimento da Flow; não é um chatbot de assuntos gerais.

Uma pergunta desconhecida agora pede esclarecimento em vez de selecionar automaticamente um texto da base. Ainda pode haver classificações erradas por palavras isoladas. Para retomar, reformule, use uma sugestão ou abra **Nova conversa** para limpar o contexto.

| Experimente | O que demonstra |
|---|---|
| Quanto custa o botijão de 13? | Consulta de preço |
| Tem P45 em Parnaíba? | Estoque demonstrativo por filial |
| Vocês aceitam cartão na entrega? | Busca nas políticas da empresa |
| Quero falar com um atendente | Transferência para pessoa |
| Quero contrato mensal de P45 para meu restaurante | Registro de oportunidade comercial |

Para usar Claude, é necessário configurar uma chave, créditos e um modelo disponível na sua conta; consulte o [guia técnico](docs/guia-tecnico.md). **O iniciador rápido sempre força o modo demonstrativo**, mesmo se existir uma chave no `.env`. Para testar o modo real de IA, rode os módulos manualmente, como descrito no guia técnico. Conectar IA não habilita vendas reais automaticamente.

## Roteiro de pitch de 5 minutos

| Tempo | O que falar e mostrar |
|---|---|
| 0:00–1:00 | Problema: pedidos repetitivos e digitação manual consomem o tempo dos atendentes. |
| 1:00–3:00 | Faça um pedido no chat, confira o resumo e confirme a venda simulada. |
| 3:00–4:00 | Peça atendimento humano e mostre o painel do gestor. |
| 4:00–5:00 | Explique os benefícios esperados e a próxima etapa: homologação com a empresa. |

Ensaiem antes. Deixem as três telas abertas e escolham uma pessoa para operar. Avisem que preços, clientes e vendas são demonstrativos. Não apresentem ganhos de conversão como resultados medidos sem uma avaliação real.

## Deu problema?

| Mensagem ou sintoma | Como resolver |
|---|---|
| Python não encontrado | Instale Python 3.12 e marque Add Python to PATH. Reabra o terminal. |
| Node/npm não encontrado | Instale Node.js 22+ e reabra o terminal. |
| Porta 8000 ou 5173 em uso | Se o Flow já estiver rodando, abra o endereço. Caso contrário, encerre o servidor que ocupa a porta. |
| Instalação de dependências falhou | Confira a internet e a mensagem no terminal; execute o iniciador novamente. |
| Página sem conexão com a API | Mantenha o iniciador aberto. Confira http://127.0.0.1:8000/api/health e os logs em `.demo-logs/`. |
| Conversa antiga continua aparecendo | Clique em Nova conversa. O histórico não é apagado ao fechar o navegador. |
| Não aparece pedido no pós-venda | A rota busca dias completos anteriores a hoje; os pedidos antigos do seed não são tratados como entregas de ontem. |

Não é necessário desativar antivírus, firewall ou a verificação de certificados para rodar a demonstração local.

## Para quem vai desenvolver

```text
backend/           API Python, agente, banco, integração ERP e testes
frontend/          Interface React/TypeScript e testes
automations/n8n/   Fluxos de nutrição, transferência e pós-venda
docs/              Arquitetura, relatório e materiais de apresentação
iniciar.cmd        Atalho de dois cliques no Windows
iniciar.ps1        Preparação e inicialização da demonstração
```

Depois de preparar o projeto, rode os testes em um terminal na raiz:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
cd ..\frontend
npm test
npm run build
```

Para editar a interface com atualização automática, use `npm run dev` no frontend em vez do servidor de apresentação. Não use os dois na mesma porta. Há também `npm run dev:mock`, que simula tudo no navegador sem backend; esse é um modo separado, útil para ensaio visual.

## Documentação e limitações

- [Guia técnico completo](docs/guia-tecnico.md): técnicas, API e configuração manual.
- [Contrato entre módulos](CONTRACT.md).
- [Arquitetura](docs/arquitetura.md).
- [Integração RevGás](docs/revgas-api.md): o envio de vendas ainda precisa de homologação.
- [Automações n8n](automations/n8n/README.md): arquivos importáveis; exigem configuração para funcionar.
- [Relatório acadêmico](docs/relatorio-extensao.md): preencher integrantes e resultados da validação.
- [Roteiro técnico de demonstração](docs/roteiro-demo.md).

Este projeto é um protótipo acadêmico. Antes de disponibilizá-lo para uso real, implementar autenticação e permissões, validar preços/estoque, homologar a RevGás e proteger os dados dos clientes. O pós-venda usa `previsao_entrega` (ou `criado_em` como fallback), pois ainda não há uma data efetiva de entrega; também falta registrar os contatos para impedir reenvios ao repetir uma execução.
