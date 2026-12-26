🇧🇷 [Ler esta documentação em Português](README.md)

# Finanças de Bolso (Bolso) — Financial Assistant with MCP

Final project developed during the **Bradesco Bootcamp – AI Agents from Scratch to Practice (DIO)**.

This project demonstrates how to bring the banking experience to where the customer already is through a plain-language chat interface, connecting **Open Finance** concepts, **MCP (*Model Context Protocol*)**, official **Pluggy** documentation, and fictitious data from the **Plaid Sandbox**.

🔗 **Live app (Stage 1 — Demo):** [https://bolsodasfinancas.lovable.app](https://bolsodasfinancas.lovable.app)

> **Transparency notice:** all banking records shown are **fictitious** (demo/Sandbox environment). The published app runs in **Stage 1 (local demo mode)** and does **not** simulate real-time banking connections or perform write operations (payments, transfers, or Pix).

---

## 🧭 Where the customer is, what the assistant answers, and data sources

- **Context:** inside the **Finanças de Bolso** conversational web app, users chat with **Bolso** to check accounts, balances, and transactions without navigating complex banking menus.
- **What Bolso answers (Stage 1):**
  - List accounts, types, and currencies (`US$`).
  - Separate **available cash** (checking and savings) from **debt** (credit card balances) and **credit limits**.
  - Show the **5 most recent transactions**, filter by period/account, and summarize spending by category.
  - Honestly decline out-of-scope requests (write operations, weather, currency conversion, or unsupported questions) without inventing numbers.
- **Data sources and roles:**
  - **Pluggy Docs MCP:** official documentation source (Brazilian Open Finance, `GET /v2/transactions` endpoints, and cursor pagination).
  - **Plaid Sandbox MCP + API:** fictitious test banking data source (`POST /accounts/get` and `POST /transactions/get`).
  - **Published Lovable app (Stage 1):** coherent local sample with **4 accounts and 12 fictitious transactions** (reference date `2026-12-25`), preserving the original currency (`USD`).

---

## 🔄 How a question flows through MCP

1. **User asks** (e.g., *"What is my balance?"*).
2. **MCP Client (OpenCode)** sends the prompt along with the available tool definitions to the LLM.
3. **LLM decides** which tool to invoke (instead of guessing or fabricating values).
4. **MCP Server** executes the lookup (Pluggy docs or Plaid Sandbox).
5. **Structured data (JSON)** returns respecting account types and Plaid's sign convention:
   - `depository` account (checking/savings) → **asset** (available cash).
   - `credit` account (credit card) → **liability** (current balance is **debt**, not available cash).
   - In Plaid `/transactions/get`, **positive (`+`)** values represent **outflows** and **negative (`-`)** values represent **inflows/refunds**.
6. **Assistant explains** the result in plain language, never summing debt into available balance.

---

## ⚙️ Configuring the MCP servers (OpenCode on Linux)

Instead of Codex on macOS (used in the course videos), I prioritized **OpenCode** (open-source) on **Linux Mint**, using the **Gemini API** as the LLM and **`uv`/`uvx`** to run Plaid's local server.

### 1. Add the Pluggy MCP (remote / Streamable HTTP, no key required)
```bash
opencode mcp add pluggy --global --url https://mcp.pluggy.ai/mcp
```

### 2. Add the Plaid Sandbox MCP (local / STDIO)
```bash
opencode mcp add plaid --global \
  --env PLAID_CLIENT_ID=YOUR_CLIENT_ID \
  --env PLAID_SECRET=YOUR_SANDBOX_SECRET \
  -- /home/YOUR_USER/.local/bin/uvx --with "plaid-python<45" mcp-server-plaid
```

### 3. Verify connections
```bash
opencode mcp list
```
Credentials are stored locally in `~/.config/opencode/opencode.json`, **outside** any Git repository.

---

## 🛠️ Real challenges faced and how I solved them

1. **`ModuleNotFoundError: No module named 'plaid.api'` in `mcp-server-plaid`:**
   - **Cause:** the package automatically pulled `plaid-python` `49.0.0`, which removed the `plaid.api` module.
   - **Fix:** pinned a compatible version directly in `uvx` with `--with "plaid-python<45"` (loaded `plaid-python 44.0.0` and connected cleanly).
2. **Intermittent `No MCP servers configured` in OpenCode `v2.1.4`:**
   - **Cause:** lazy loading in the background `opencode serve --service` process.
   - **Fix:** updated OpenCode to **`v2.6.7`**, which immediately displays both MCPs connected on the start screen.
3. **API query failing because `node` was not installed on Linux:**
   - **Cause:** on the first P07 run, the model (`Gemini 3.5 Flash Lite`) tried using Node.js (not installed), stopped, and returned an *illustrative* table.
   - **Fix:** identified the issue, switched OpenCode to a higher-reasoning model, and instructed it to use **`python3`** (`urllib.request` + `json`) reading only `PLAID_CLIENT_ID` and `PLAID_SECRET` from `mcp.servers.plaid.environment` — retrieving real Sandbox data (`HTTP 200`) and deleting the temporary script afterward.

---

## 📊 Real results queried from Plaid Sandbox (via OpenCode)

- **Environment:** `https://sandbox.plaid.com`
- **Confirmed institution:** `First Platypus Bank (ins_109508)`
- **Endpoints:** `POST /accounts/get` (`HTTP 200`) and `POST /transactions/get` (`HTTP 200`)
- **Period queried (90 days):** `2026-09-27` to `2026-12-25`
- **Volume:** **14 accounts** and **48 posted transactions** (`0` pending)
- **Financial separation (USD):**
  - Depository cash (`depository`, 6 accounts): `US$ 62,589.00` current / `US$ 61,569.00` available (`Plaid CD` has no available balance reported).
  - Investments (`investment`, 2 accounts): `US$ 23,952.7405`.
  - Debt (`credit` + `loan`, 6 accounts): `US$ 163,705.89` (`US$ 5,430.00` in credit cards and `US$ 158,275.89` in loans).
  - Credit limits reported: `US$ 12,000.00` on credit cards (`Business Credit Card` with `US$ 4,980.00` available) and `US$ 61,148.00` on `HELOC` (`US$ 47,647.50` available).

---

## 🎨 Lovable specification (Stage 1) and validation

I adapted the challenge's practical guide specification for the **Finanças de Bolso** brand (assistant **Bolso**, monogram **B**, deep green, white, and light gray palette), replacing Codex/macOS references with my actual **OpenCode** (Linux) workflow and updating the real queried date range (`2026-09-27` to `2026-12-25`).

**Manual validation completed on the preview (desktop & mobile):**
- `Enter` and send button working; empty messages blocked.
- Clickable suggestions triggering real lookups over the local sample.
- New conversation and session history working.
- Clear separation between available cash (`US$ 300.00`), debt (`US$ 5,430.00`), and available credit (`US$ 4,980.00`).
- Out-of-scope requests (*"send a Pix"*, *"what's the weather?"*, unsupported follow-ups) answered honestly, stating Stage 1 is local demo mode with no AI connected.

---

## 🚀 Next steps / Planned improvements (Stage 2)

1. **Secure backend** (replaceable service layer) keeping `PLAID_CLIENT_ID`, `PLAID_SECRET`, and `PLAID_ACCESS_TOKEN` strictly server-side.
2. **Session-scoped access control** and live integration with Plaid Sandbox read endpoints (evaluating `/transactions/sync` for continuous updates).
3. **Connected AI** to interpret free-form questions over deterministic backend calculations.
4. **100% open-source version** of the app for continued portfolio growth.

---

## 🔒 Security & Privacy
- No credentials, tokens, or passwords were committed to this repository.
- The app exclusively uses fictitious data and read-only operations.
