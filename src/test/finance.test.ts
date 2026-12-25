import { describe, expect, it } from 'vitest';
import { balances, money, summarize, transactions, selectTransactions, defaultFilters, interpret, localFinanceService } from '@/lib/finance';
describe('Regras financeiras da demonstração', () => {
  it('preserva USD e sinaliza campos ausentes', () => { expect(money(110)).toBe('US$ 110,00'); expect(money(null)).toBe('Não informado'); });
  it('separa dinheiro de dívida e crédito', () => { expect(balances()).toEqual({ available: 300, debt: 5430, credit: 4980 }); });
  it('interpreta positivos como saídas e negativos como entradas', () => { const s = summarize(transactions); expect(s.income).toBe(300); expect(s.outflow).toBe(304); });
  it('exclui pendências dos totais confirmados', () => { const s = summarize(transactions); expect(s.pendingOutflow).toBe(65); expect(s.pendingIncome).toBe(0); expect(s.consumption).toBe(254); });
  it('não conta transferências como consumo', () => { expect(summarize(transactions.filter(t => t.transfer)).consumption).toBe(0); });
  it('calcula alimentação somente sobre a mesma amostra', () => { expect(summarize(transactions).food).toBe(111); });
  it('filtra por período e conta e ordena as cinco recentes', () => { const rows = selectTransactions({ start: '2026-12-20', end: '2026-12-25', account: 'checking' }); expect(rows.map(t => t.id)).toEqual(['t01','t03','t04']); expect(selectTransactions(defaultFilters).slice(0,5).map(t => t.id)).toEqual(['t01','t02','t03','t04','t05']); });
  it('não inventa respostas sem suporte', () => { expect(interpret('Quanto terei amanhã?', defaultFilters).kind).toBe('unsupported'); expect(interpret('Transfira dinheiro', defaultFilters).kind).toBe('unsupported'); });
  it('aceita conta e datas explícitas no chat', () => { const answer = interpret('Ver transações Plaid Checking de 20/12/2026 a 25/12/2026', defaultFilters); expect(answer.rows).toHaveLength(3); });
  it('preserva o cartão empresarial sem confundi-lo com o pessoal', () => { expect(interpret('Consultar meus saldos Plaid Business Credit Card', defaultFilters).filters.account).toBe('business'); });
  it('informa erro em período invertido', async () => { await expect(localFinanceService.ask('transações', { ...defaultFilters, start: '2027-01-01' })).rejects.toThrow('Escolha um período válido'); });
});