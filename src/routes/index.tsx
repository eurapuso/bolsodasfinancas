import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, ArrowDownLeft, Wallet, Landmark, CreditCard, MessageSquare, Plus, ChevronRight, ShieldCheck, Sparkles, Utensils, ListFilter, X, Menu, Info, Clock3, CircleHelp, Check, SlidersHorizontal } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { accounts, balances, dateLabel, defaultFilters, localFinanceService, money, referenceDate, summarize, type Answer, type Filters } from '@/lib/finance';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Finanças de Bolso — Converse com suas finanças' }, { name: 'description', content: 'Conheça o Bolso: contas, saldos e gastos explicados em uma demonstração educacional com dados fictícios.' }, { property: 'og:title', content: 'Finanças de Bolso' }, { property: 'og:description', content: 'Suas finanças, em uma boa conversa. Demonstração com dados fictícios.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: FinanceApp,
});
const suggestions = [
  { text: 'Mostrar minhas contas', sub: 'Conheça suas contas de exemplo', icon: Landmark },
  { text: 'Consultar meus saldos', sub: 'Disponível, dívidas e crédito', icon: Wallet },
  { text: 'Ver minhas últimas transações', sub: 'As 5 movimentações mais recentes', icon: ArrowUpRight },
  { text: 'Quanto gastei com alimentação?', sub: 'Um olhar sobre seus gastos', icon: Utensils },
  { text: 'Resumir minhas movimentações', sub: 'Veja o panorama por categoria', icon: ListFilter },
];
type Message = { role: 'user'; text: string } | { role: 'assistant'; answer: Answer } | { role: 'error'; text: string };
type Conversation = { id: number; title: string; messages: Message[] };
function Brand({ small = false }: { small?: boolean }) { return <span className={`brand-mark ${small ? 'small' : ''}`} aria-hidden="true">B<span className="brand-dot" /></span>; }
function FinanceApp() {
  const [conversations, setConversations] = useState<Conversation[]>([{ id: 1, title: 'Nova conversa', messages: [] }]);
  const [active, setActive] = useState(1);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [info, setInfo] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const bottom = useRef<HTMLDivElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const conversation = conversations.find(c => c.id === active);
  const messages = conversation?.messages ?? [];
  const totals = balances();
  useEffect(() => setReady(true), []);
  useEffect(() => { if (messages.length) bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length, loading]);
  function newConversation() {
    if (loading) return;
    const id = Math.max(...conversations.map(c => c.id)) + 1;
    setConversations(prev => [...prev, { id, title: 'Nova conversa', messages: [] }]); setActive(id); setInput(''); setMobileNav(false); setShowFilters(false); setFilters(defaultFilters); scrollArea.current?.scrollTo({ top: 0, behavior: 'instant' });
  }
  async function send(text: string) {
    const question = text.trim(); if (!question || loading) return;
    const target = active;
    setInput(''); setLoading(true);
    setConversations(prev => prev.map(c => c.id === target ? { ...c, title: c.messages.length ? c.title : question, messages: [...c.messages, { role: 'user', text: question }] } : c));
    try {
      const answer = await localFinanceService.ask(question, filters);
      setConversations(prev => prev.map(c => c.id === target ? { ...c, messages: [...c.messages, { role: 'assistant', answer }] } : c));
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Não foi possível consultar a amostra. Tente novamente.';
      setConversations(prev => prev.map(c => c.id === target ? { ...c, messages: [...c.messages, { role: 'error', text }] } : c));
    } finally { setLoading(false); }
  }
  return <div className="app-shell">
    {mobileNav && <button className="nav-scrim" aria-label="Fechar menu" onClick={() => setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav ? 'mobile-open' : ''}`}>
      <div className="sidebar-brand"><Brand /><div><strong>Finanças<br />de Bolso<span className="title-dot">.</span></strong></div></div>
      <button className="new-chat" onClick={newConversation} disabled={loading}><Plus size={18} /> Nova conversa <span>↗</span></button>
      <div className="nav-label">SEU ESPAÇO</div>
      <button className="nav-item selected" onClick={() => setMobileNav(false)}><MessageSquare size={18} /> Conversar com o Bolso <ChevronRight size={14} /></button>
      <button className="nav-item" onClick={() => { setMobileNav(false); void send('Mostrar minhas contas'); }} disabled={loading}><Landmark size={18} /> Minhas contas</button>
      <div className="history-heading"><span>CONVERSAS DESTA SESSÃO</span><Clock3 size={13} /></div>
      <div className="history-list">{conversations.filter(c => c.messages.length).length === 0 ? <p>Uma boa conversa<br />começa por aqui.</p> : conversations.filter(c => c.messages.length).slice().reverse().map(c => <button key={c.id} className={`history-item ${active === c.id ? 'active' : ''}`} disabled={loading} onClick={() => { setActive(c.id); setMobileNav(false); }}><MessageSquare size={15} /><span>{c.title}</span></button>)}</div>
      <div className="sidebar-bottom"><div className="safe-note"><ShieldCheck size={20} /><div><strong>Um espaço para aprender</strong><p>Sem movimentar dinheiro.<br />Sem conectar contas reais.</p></div></div><button className="about-button" onClick={() => { setInfo(true); setMobileNav(false); }}><CircleHelp size={17} /> Sobre a demonstração <ArrowUpRight size={14} /></button><div className="user-profile"><div className="profile-avatar">V</div><div><strong>Visitante</strong><span>Modo de demonstração</span></div><span className="visitor-dot" /></div></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="header-title"><button className="mobile-menu icon-button" aria-label="Abrir menu" onClick={() => setMobileNav(true)}><Menu size={21} /></button><span>Seu assistente financeiro</span><span className="header-divider" /><span className="header-bolso">Bolso <span className="status-dot" /></span></div><button className="demo-badge" onClick={() => setInfo(true)}><span /> Demonstração · Dados fictícios <Info size={13} /></button></header>
      <div className="content-layout"><main className="chat-main">
        <div className="conversation-scroll" ref={scrollArea}>
          {messages.length === 0 ? <section className="welcome"><div className="welcome-symbol"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><Brand /><span className="sparkle"><Sparkles size={17} /></span></div><div className="eyebrow">MENOS COMPLICAÇÃO. MAIS CLAREZA.</div><h1>Suas finanças,<br />em uma boa conversa.</h1><p className="greeting">Olá! Sou o Bolso. O que você quer<br className="desktop-break" /> entender sobre suas finanças?</p><div className="suggestion-grid">{suggestions.map(({ text, sub, icon: Icon }, i) => <button key={text} className={`suggestion ${i === 4 ? 'wide' : ''}`} onClick={() => void send(text)} disabled={loading || !ready}><span className="suggestion-icon"><Icon size={20} /></span><span><strong>{text}</strong><small>{sub}</small></span><ChevronRight size={16} /></button>)}</div><div className="welcome-foot"><ShieldCheck size={14} /> Só consultas. Você está no controle.</div></section> : <section className="message-list" aria-label="Conversa com Bolso">{messages.map((message, index) => message.role === 'user' ? <div className="user-message" key={index}><span>{message.text}</span><div className="message-avatar">V</div></div> : message.role === 'error' ? <div className="error-message" role="alert" key={index}>{message.text}<button onClick={() => { const previous = messages[index - 1]; if (previous?.role === 'user') void send(previous.text); }} disabled={loading}>Tentar novamente</button></div> : <div className="assistant-message" key={index}><Brand small /><div className="answer-content"><div className="assistant-label">Bolso <span>Assistente · modo local</span></div><AnswerView answer={message.answer} /></div></div>)}{loading && <div className="assistant-message"><Brand small /><div role="status" className="loading-answer"><span className="loading-dots">•••</span> Consultando a amostra…</div></div>}<div ref={bottom} /></section>}
        </div>
        <div className="composer-area">{showFilters && <div className="filter-panel"><label>De<input aria-label="Data inicial" type="date" value={filters.start} onChange={e => setFilters(f => ({ ...f, start: e.target.value }))} /></label><label>Até<input aria-label="Data final" type="date" value={filters.end} onChange={e => setFilters(f => ({ ...f, end: e.target.value }))} /></label><div className="account-select"><span>Conta</span><Select value={filters.account} onValueChange={account => setFilters(f => ({ ...f, account }))}><SelectTrigger aria-label="Filtrar por conta"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas as contas</SelectItem>{accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div><button className="icon-button" aria-label="Restaurar filtros" onClick={() => setFilters(defaultFilters)}><X size={16} /></button></div>}
          <form className="composer" onSubmit={e => { e.preventDefault(); void send(input); }}><textarea aria-label="Mensagem para o Bolso" placeholder="Pergunte ao Bolso sobre suas finanças…" value={input} rows={1} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(input); } }} /><div className="composer-tools"><button type="button" className={`filter-button ${showFilters ? 'active' : ''}`} aria-label="Filtros de período e conta" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={18} /></button><span className="composer-divider" /><button className="send-button" type="submit" aria-label="Enviar mensagem" disabled={!input.trim() || loading || !ready}><ArrowUp size={20} /></button></div></form><div className="composer-caption"><span>Bolso usa apenas os dados desta amostra.</span><span>Enter para enviar <span className="keycap">↵</span></span></div><div className="reference-mobile">Referência: 25/12/2026 · Amostra local fictícia</div>
        </div>
      </main>
      <aside className="overview"><div className="overview-title"><span>Seu bolso, em resumo</span><Wallet size={17} /></div><p className="overview-subtitle">Um ponto de partida para a conversa.</p><div className="balance-card"><span className="balance-label"><span className="balance-icon"><Wallet size={17} /></span> Dinheiro disponível</span><strong>{money(totals.available)}</strong><span className="balance-description">Conta corrente + poupança</span><div className="balance-card-footer"><span>2 contas · USD</span><Check size={14} /></div></div><div className="debt-row"><span><CreditCard size={15} /> Dívidas em cartões</span><strong>{money(totals.debt)}</strong></div><div className="debt-row"><span><ArrowUpRight size={15} /> Crédito disponível*</span><strong>{money(totals.credit)}</strong></div><p className="credit-disclaimer">*Limite não é dinheiro disponível. Um cartão não informa o crédito disponível.</p><div className="overview-divider" /><div className="accounts-heading"><strong>Contas da amostra</strong><span>4</span></div><div className="mini-accounts">{accounts.map(a => <button key={a.id} onClick={() => void send(`Consultar meus saldos ${a.name}`)} disabled={loading}><span className="account-icon">{a.kind === 'cash' ? <Landmark size={17} /> : <CreditCard size={17} />}</span><span><strong>{a.name.replace('Plaid ', '')}</strong><small>{a.type} · USD</small></span><ChevronRight size={14} /></button>)}</div><div className="source-box"><div><span className="status-dot" /><strong>Amostra local · Etapa 1</strong></div><p>Dados criados para esta prévia.<br />Modelo de contas: Plaid Sandbox.</p><span><Clock3 size={13} /> Referência: {dateLabel(referenceDate)}</span></div><button className="overview-help" onClick={() => setInfo(true)}>Como esta demonstração funciona <ArrowUpRight size={14} /></button></aside>
      </div>
    </div>
    {info && <div className="modal-backdrop" onClick={() => setInfo(false)}><section className="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-title" onClick={e => e.stopPropagation()}><button className="modal-close icon-button" aria-label="Fechar explicação" onClick={() => setInfo(false)}><X size={20} /></button><Brand /><h2 id="info-title">Um espaço para aprender.</h2><p>Esta prévia usa 4 contas e 12 transações fictícias criadas localmente, de 27/09/2026 a 25/12/2026. Não reproduz os 14 registros de contas e 48 transações consultados no OpenCode.</p><h3>O que funciona agora</h3><p>Contas, saldos, cinco transações recentes, filtros e resumos calculados. O Bolso responde por regras locais, sem IA conectada. O histórico dura apenas nesta sessão da página e é apagado ao recarregar.</p><h3>Para ativar a Etapa 2</h3><p>Será necessário configurar um serviço seguro no Lovable Cloud, proteger o acesso por sessão e integrar somente a Plaid Sandbox. Os segredos e o token do Item ficam no servidor; os MCPs do OpenCode não são conectados automaticamente.</p><p>Depois, conectar a IA às consultas de leitura e aos totais calculados. Nenhum serviço ou custo foi ativado nesta etapa. Configurações e eventuais custos deverão ser explicados antes da ativação.</p><div className="info-source"><ShieldCheck size={17} /> Somente leitura. Nenhuma operação bancária.</div><small>Pluggy: fonte de documentação. Plaid: origem prevista dos dados de teste da Etapa 2.</small><button className="modal-done" onClick={() => setInfo(false)}>Entendi</button></section></div>}
  </div>;
}
function AnswerView({ answer }: { answer: Answer }) {
  const stats = summarize(answer.rows);
  const selectedAccounts = accounts.filter(a => answer.filters.account === 'all' || a.id === answer.filters.account);
  const shown = answer.recent ? answer.rows.slice(0, 5) : answer.rows;
  return <><p className="answer-text">{answer.text}</p>
    {(answer.kind === 'accounts' || answer.kind === 'balances') && <div className="answer-accounts">{selectedAccounts.map(a => <div className="answer-account" key={a.id}><div><strong>{a.name}</strong><span>{a.type} · {a.currency}</span></div><dl><div><dt>{a.kind === 'cash' ? 'Saldo atual' : 'Saldo devedor'}</dt><dd>{money(a.current)}</dd></div><div><dt>{a.kind === 'cash' ? 'Dinheiro disponível' : 'Crédito disponível'}</dt><dd>{money(a.available)}</dd></div></dl></div>)}</div>}
    {(answer.kind === 'transactions' || answer.kind === 'food') && <div className="transaction-table">{(answer.kind === 'food' ? answer.rows.filter(t => t.category === 'Alimentação') : shown).map(t => <div className="transaction-row" key={t.id}><span className={`transaction-icon ${t.amount < 0 ? 'incoming' : ''}`}>{t.amount < 0 ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span><div><strong>{t.description}</strong><small>{dateLabel(t.date)} · {accounts.find(a => a.id === t.accountId)?.name} · {t.category}</small>{t.pending && <span className="pending-label">Pendente</span>}</div><span className={`transaction-value ${t.amount < 0 ? 'incoming' : ''}`}>{t.amount < 0 ? '+' : '−'}{money(Math.abs(t.amount))}</span></div>)}{(answer.kind === 'food' ? answer.rows.filter(t => t.category === 'Alimentação') : shown).length === 0 && <p className="empty-rows">Nenhuma transação encontrada neste recorte.</p>}</div>}
    {answer.kind === 'summary' && <><div className="summary-grid"><div><span>Entradas confirmadas</span><strong>{money(stats.income)}</strong></div><div><span>Saídas confirmadas</span><strong>{money(stats.outflow)}</strong></div><div><span>Consumo confirmado</span><strong>{money(stats.consumption)}</strong></div></div><div className="category-chart"><h3>Gastos por categoria</h3>{stats.categories.map(c => <div key={c.name}><div><span>{c.name}</span><strong>{money(c.amount)}</strong></div><div className="chart-track"><div style={{ width: `${stats.consumption ? c.amount / stats.consumption * 100 : 0}%` }} /></div></div>)}{stats.categories.length === 0 && <p>Nenhum gasto confirmado neste recorte.</p>}</div><p className="answer-note">Pendentes, fora dos totais: saídas {money(stats.pendingOutflow)} · entradas {money(stats.pendingIncome)}.</p></>}
    {answer.kind !== 'unsupported' && <div className="answer-source"><span>{answer.kind === 'accounts' || answer.kind === 'balances' ? `${selectedAccounts.length} contas · Referência: ${dateLabel(referenceDate)}` : `${dateLabel(answer.filters.start)} a ${dateLabel(answer.filters.end)} · ${answer.rows.length} registros analisados${answer.kind === 'transactions' ? ` · ${shown.length} exibidos` : ''}`}</span><br />Amostra local fictícia · USD · Sem atualização em tempo real</div>}
  </>;
}
