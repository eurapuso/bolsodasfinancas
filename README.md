🌎 [Read this documentation in English](README.en.md)

# Finanças de Bolso (Bolso) — Assistente Financeiro com MCP

Projeto final desenvolvido no **Bootcamp Bradesco – Agentes de IA do Zero à Prática (DIO)**.

A proposta demonstra como levar a experiência bancária para onde o cliente já está por meio de um chat em linguagem simples, conectando conceitos de **Open Finance**, **MCP (*Model Context Protocol*)**, documentação oficial da **Pluggy** e dados fictícios do **Plaid Sandbox**.

🔗 **App publicado (Etapa 1 — Demonstração):** [https://bolsodasfinancas.lovable.app](https://bolsodasfinancas.lovable.app)

> **Aviso de transparência:** todos os dados bancários exibidos são **fictícios** (ambiente de demonstração/Sandbox). A interface publicada opera na **Etapa 1 (modo demonstrativo com dados locais)** e **não** simula conexão em tempo real nem realiza operações bancárias de escrita (pagamentos, transferências ou Pix).

---

## 🧭 Onde o cliente está, o que o assistente responde e de onde vem cada dado

- **Contexto:** dentro do web app conversacional **Finanças de Bolso**, a pessoa usuária conversa com o assistente **Bolso** para consultar contas, saldos e transações sem precisar navegar por menus bancários complexos.
- **O que o Bolso responde (Etapa 1):**
  - Listar contas, tipos e moedas (`US$`).
  - Separar **dinheiro disponível** (conta corrente e poupança) de **dívidas** (fatura de cartão) e **limites de crédito**.
  - Mostrar as **5 transações mais recentes**, filtrar por período/conta e resumir por categoria.
  - Recusar com honestidade perguntas fora do escopo (operações de escrita, clima, conversão de moeda ou perguntas sem suporte na amostra local), sem inventar números.
- **Origem dos dados e papéis:**
  - **Pluggy Docs MCP:** fonte de documentação oficial (Open Finance brasileiro, endpoints `GET /v2/transactions` e paginação por cursor).
  - **Plaid Sandbox MCP + API:** fonte dos dados bancários fictícios de teste (`POST /accounts/get` e `POST /transactions/get`).
  - **App publicado no Lovable (Etapa 1):** amostra local coerente com **4 contas e 12 transações fictícias** (data de referência `25/12/2026`), preservando a moeda original (`USD`).

---

## 🔄 Como funciona o caminho de uma pergunta no MCP

1. **Usuário pergunta** (ex.: *"Qual é o meu saldo?"*).
2. **Cliente MCP (OpenCode)** envia a pergunta junto ao cardápio de ferramentas disponíveis ao LLM.
3. **LLM decide** qual ferramenta consultar (em vez de adivinhar ou inventar valores).
4. **Servidor MCP** executa a consulta (documentação na Pluggy ou Sandbox na Plaid).
5. **Dados estruturados (JSON)** retornam respeitando o tipo da conta e a convenção de sinais da Plaid:
   - Conta `depository` (corrente/poupança) → **ativo** (dinheiro disponível).
   - Conta `credit` (cartão de crédito) → **passivo** (o saldo atual representa **dívida/fatura**, não dinheiro disponível).
   - Em `/transactions/get` na Plaid, valores **positivos (`+`)** representam **saídas** e **negativos (`-`)** representam **entradas/estornos**.
6. **Assistente explica** o resultado em linguagem simples, sem somar dívida com saldo disponível.

---

## ⚙️ Como configurar os servidores MCP (OpenCode no Linux)

Em vez do Codex no Mac (usado nas aulas), priorizei o **OpenCode** (código aberto) no **Linux Mint**, usando **Gemini API** como LLM e **`uv`/`uvx`** para executar o servidor local da Plaid.

### 1. Adicionar o MCP da Pluggy (remoto / Streamable HTTP, sem chave)
```bash
opencode mcp add pluggy --global --url https://mcp.pluggy.ai/mcp
```

### 2. Adicionar o MCP da Plaid Sandbox (local / STDIO)
```bash
opencode mcp add plaid --global \
  --env PLAID_CLIENT_ID=SEU_CLIENT_ID \
  --env PLAID_SECRET=SEU_SANDBOX_SECRET \
  -- /home/SEU_USUARIO/.local/bin/uvx --with "plaid-python<45" mcp-server-plaid
```

### 3. Verificar conexões
```bash
opencode mcp list
```
As credenciais ficam armazenadas localmente em `~/.config/opencode/opencode.json`, **fora** de qualquer repositório Git.

---

## 🛠️ Desafios reais enfrentados e como resolvi

1. **Erro `ModuleNotFoundError: No module named 'plaid.api'` no `mcp-server-plaid`:**
   - **Causa:** o pacote instalou automaticamente o `plaid-python` `49.0.0`, que removeu o módulo `plaid.api`.
   - **Solução:** fixar uma versão compatível diretamente no `uvx` usando `--with "plaid-python<45"` (carregou o `plaid-python 44.0.0` e conectou sem erros).
2. **`No MCP servers configured` intermitente no OpenCode `v2.1.4`:**
   - **Causa:** carregamento preguiçoso (*lazy loading*) do serviço `opencode serve --service`.
   - **Solução:** atualizar o OpenCode para a **`v2.6.7`**, passando a exibir os dois MCPs conectados já na tela inicial.
3. **Falha ao consultar a API com `node` inexistente no Linux:**
   - **Causa:** na primeira execução do prompt P07, o modelo (`Gemini 3.5 Flash Lite`) tentou usar Node.js (não instalado), desistiu e retornou uma tabela *ilustrativa*.
   - **Solução:** identifiquei a limitação, troquei o modelo no OpenCode para uma opção de raciocínio mais forte (`high`) e orientei o uso de **`python3`** (`urllib.request` + `json`) lendo apenas `PLAID_CLIENT_ID` e `PLAID_SECRET` de `mcp.servers.plaid.environment` — obtendo os dados reais do Sandbox (`HTTP 200`) e removendo o script temporário ao final.

---

## 📊 Resultados reais consultados no Plaid Sandbox (via OpenCode)

- **Ambiente:** `https://sandbox.plaid.com`
- **Instituição confirmada:** `First Platypus Bank (ins_109508)`
- **Endpoints:** `POST /accounts/get` (`HTTP 200`) e `POST /transactions/get` (`HTTP 200`)
- **Período consultado (90 dias):** `27/09/2026` a `25/12/2026`
- **Volume:** **14 contas** e **48 transações** confirmadas (`0` pendentes)
- **Separação financeira (USD):**
  - Dinheiro em contas de depósito (`depository`, 6 contas): `US$ 62.589,00` atual / `US$ 61.569,00` disponível (`Plaid CD` sem disponível informado).
  - Investimentos (`investment`, 2 contas): `US$ 23.952,7405`.
  - Dívidas (`credit` + `loan`, 6 contas): `US$ 163.705,89` (sendo `US$ 5.430,00` em cartões e `US$ 158.275,89` em empréstimos).
  - Limites de crédito informados: `US$ 12.000,00` em cartões (`Business Credit Card` com `US$ 4.980,00` disponíveis) e `US$ 61.148,00` em linha `HELOC` (`US$ 47.647,50` disponíveis).

---

## 🎨 Especificação enviada ao Lovable (Etapa 1) e ajustes realizados

Adaptei a especificação do guia prático do desafio para a marca **Finanças de Bolso** (assistente **Bolso**, monograma **B**, paleta em verde profundo, branco e cinza claro), substituindo as referências do Codex/Mac pelo meu processo real no **OpenCode** (Linux) e atualizando o período real consultado (`27/09/2026 a 25/12/2026`).

**Validação manual realizada na prévia (desktop e celular):**
- Envio por `Enter` e botão funcionando; mensagens vazias bloqueadas.
- Sugestões clicáveis executando consultas reais sobre a amostra local.
- Nova conversa e histórico da sessão funcionando.
- Separação clara entre dinheiro disponível (`US$ 300,00`), dívidas (`US$ 5.430,00`) e crédito disponível (`US$ 4.980,00`).
- Perguntas fora do escopo (*"me faz um pix de 100 reais"*, *"como está o clima hoje?"*, dúvidas sem suporte) respondidas com honestidade, indicando que a Etapa 1 é demonstrativa e sem IA conectada.

---

## 🚀 Próximos passos / Melhorias escolhidas (Etapa 2)

1. **Backend seguro** (camada de serviços substituível) para manter `PLAID_CLIENT_ID`, `PLAID_SECRET` e `PLAID_ACCESS_TOKEN` exclusivamente no servidor.
2. **Controle de acesso por sessão** e integração real aos endpoints de leitura da Plaid Sandbox (avaliando `/transactions/sync` para atualização contínua).
3. **IA conectada** para interpretar perguntas livres sobre os cálculos feitos pelo código (ex.: explicar a diferença entre saldo atual e disponível em linguagem natural).
4. **Versão 100% open-source** do app.

---

## 🔒 Segurança e Privacidade
- Nenhuma credencial, token ou senha foi versionada neste repositório.
- O app utiliza exclusivamente dados fictícios e operações de leitura.
