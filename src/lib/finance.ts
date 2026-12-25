export type Account = { id: string; name: string; type: string; kind: 'cash' | 'credit'; current: number; available: number | null; currency: 'USD'; mask: string };
export type Transaction = { id: string; accountId: string; date: string; description: string; amount: number; category: string; pending: boolean; transfer: boolean };
export const referenceDate = '2026-12-25';
export const sampleStart = '2026-09-27';
export const accounts: Account[] = [
  { id: 'checking', name: 'Plaid Checking', type: 'Conta corrente', kind: 'cash', current: 110, available: 100, currency: 'USD', mask: '0000' },
  { id: 'saving', name: 'Plaid Saving', type: 'Poupança', kind: 'cash', current: 210, available: 200, currency: 'USD', mask: '1111' },
  { id: 'credit', name: 'Plaid Credit Card', type: 'Cartão de crédito', kind: 'credit', current: 410, available: null, currency: 'USD', mask: '3333' },
  { id: 'business', name: 'Plaid Business Credit Card', type: 'Cartão empresarial', kind: 'credit', current: 5020, available: 4980, currency: 'USD', mask: '4444' },
];
// Educational fixtures authored for Stage 1; not a fetched Plaid response.
export const transactions: Transaction[] = [
  { id: 't01', accountId: 'checking', date: '2026-12-24', description: 'Whole Foods Market', amount: 42.5, category: 'Alimentação', pending: false, transfer: false },
  { id: 't02', accountId: 'credit', date: '2026-12-23', description: 'Starbucks', amount: 8.5, category: 'Alimentação', pending: false, transfer: false },
  { id: 't03', accountId: 'checking', date: '2026-12-22', description: 'Uber', amount: 18, category: 'Transporte', pending: false, transfer: false },
  { id: 't04', accountId: 'checking', date: '2026-12-21', description: 'Depósito de salário — exemplo', amount: -250, category: 'Renda', pending: false, transfer: false },
  { id: 't05', accountId: 'business', date: '2026-12-20', description: 'Amazon', amount: 65, category: 'Compras', pending: true, transfer: false },
  { id: 't06', accountId: 'checking', date: '2026-12-18', description: 'Transferência para poupança', amount: 50, category: 'Transferências', pending: false, transfer: true },
  { id: 't07', accountId: 'saving', date: '2026-12-18', description: 'Transferência recebida', amount: -50, category: 'Transferências', pending: false, transfer: true },
  { id: 't08', accountId: 'credit', date: '2026-12-15', description: 'Netflix', amount: 15, category: 'Lazer', pending: false, transfer: false },
  { id: 't09', accountId: 'checking', date: '2026-11-28', description: 'Trader Joe’s', amount: 36, category: 'Alimentação', pending: false, transfer: false },
  { id: 't10', accountId: 'business', date: '2026-11-10', description: 'Office Depot', amount: 80, category: 'Compras', pending: false, transfer: false },
  { id: 't11', accountId: 'checking', date: '2026-10-12', description: 'Shell', amount: 30, category: 'Transporte', pending: false, transfer: false },
  { id: 't12', accountId: 'credit', date: '2026-09-27', description: 'Restaurante — exemplo', amount: 24, category: 'Alimentação', pending: false, transfer: false },
];
export const money = (value: number | null) => value === null ? 'Não informado' : `US$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const dateLabel = (date: string) => date.split('-').reverse().join('/');
export function balances() {
  return { available: accounts.filter(a => a.kind === 'cash').reduce((s, a) => s + (a.available ?? 0), 0), debt: accounts.filter(a => a.kind === 'credit').reduce((s, a) => s + a.current, 0), credit: accounts.filter(a => a.kind === 'credit').reduce((s, a) => s + (a.available ?? 0), 0) };
}
export type Filters = { start: string; end: string; account: string };
export const defaultFilters: Filters = { start: sampleStart, end: referenceDate, account: 'all' };
export function selectTransactions(filters: Filters) {
  return transactions.filter(t => t.date >= filters.start && t.date <= filters.end && (filters.account === 'all' || t.accountId === filters.account)).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}
export function summarize(rows: Transaction[]) {
  const confirmed = rows.filter(t => !t.pending);
  const sum = (items: Transaction[]) => Math.round(items.reduce((s, t) => s + Math.abs(t.amount), 0) * 100) / 100;
  const spending = confirmed.filter(t => t.amount > 0 && !t.transfer);
  const categories = [...new Set(spending.map(t => t.category))].map(name => ({ name, amount: sum(spending.filter(t => t.category === name)) })).sort((a, b) => b.amount - a.amount);
  return { income: sum(confirmed.filter(t => t.amount < 0)), outflow: sum(confirmed.filter(t => t.amount > 0)), consumption: sum(spending), pendingOutflow: sum(rows.filter(t => t.pending && t.amount > 0)), pendingIncome: sum(rows.filter(t => t.pending && t.amount < 0)), food: sum(spending.filter(t => t.category === 'Alimentação')), categories };
}
export type Answer = { kind: 'accounts' | 'balances' | 'transactions' | 'summary' | 'food' | 'unsupported'; text: string; rows: Transaction[]; filters: Filters; recent: boolean };
export interface FinanceService { ask: (question: string, filters: Filters) => Promise<Answer> }
export function interpret(question: string, filters: Filters): Answer {
  const q = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const account = accounts.find(a => q.includes(a.name.toLowerCase())) ?? accounts.find(a => new RegExp(`\\b${a.id}\\b`).test(q));
  const effective = { ...filters, ...(account ? { account: account.id } : {}) };
  const dates = [...q.matchAll(/(\d{2})\/(\d{2})\/(\d{4})/g)].map(m => `${m[3]}-${m[2]}-${m[1]}`);
  if (dates.length) { effective.start = dates[0] ?? filters.start; effective.end = dates[1] ?? effective.start; }
  const rows = selectTransactions(effective);
  let kind: Answer['kind'] = 'unsupported';
  if (/pagar|pagamento|transfira|transferir|emprestimo|contratar|previ|amanha|recorr|real|brl|cotacao|atualiz|conect/.test(q)) kind = 'unsupported';
  else if (/alimenta|comida|restaurante/.test(q)) kind = 'food';
  else if (/saldo|disponivel|divida|limite/.test(q)) kind = 'balances';
  else if (/transac|ultimas|extrato/.test(q)) kind = 'transactions';
  else if (/resum|movimenta|categoria|gastei|gastos/.test(q)) kind = 'summary';
  else if (/conta/.test(q)) kind = 'accounts';
  const texts: Record<Answer['kind'], string> = {
    accounts: effective.account !== 'all' ? `Aqui está a conta de exemplo ${accounts.find(a => a.id === effective.account)?.name ?? 'selecionada'}, em dólar americano (USD).` : 'Aqui estão suas 4 contas de exemplo. Todas estão em dólar americano (USD).',
    balances: 'Vamos separar as coisas: dinheiro disponível é diferente de dívida e de crédito para usar.',
    transactions: 'Aqui estão as movimentações da amostra, da mais recente para a mais antiga. Valores pendentes estão identificados.',
    summary: 'Este é o resumo das movimentações da amostra. Transferências aparecem nas entradas e saídas, mas não nos gastos por categoria.',
    food: `Você gastou ${money(summarize(rows).food)} com alimentação em transações confirmadas neste período.`,
    unsupported: 'Não consigo responder a esse pedido com a amostra disponível. Nesta etapa, não há IA conectada, dados em tempo real, conversão de moedas ou operações bancárias. Posso mostrar contas, saldos, transações e gastos por categoria.',
  };
  return { kind, text: texts[kind], rows, filters: effective, recent: /ultim|recente/.test(q) };
}
export const localFinanceService: FinanceService = {
  async ask(question, filters) {
    if (!filters.start || !filters.end || filters.start > filters.end) throw new Error('Escolha um período válido: a data inicial deve vir antes da final.');
    await new Promise(resolve => setTimeout(resolve, 450));
    return interpret(question, filters);
  },
};