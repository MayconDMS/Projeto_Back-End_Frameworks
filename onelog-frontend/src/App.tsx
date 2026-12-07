import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import sidebarToggleIcon from "./assets/sidebar-toggle.png";
import oneLogIcon from "./assets/onelog-elephant.png";
import { AuthUser, useAuth } from "./auth/AuthContext";
import { HomeRedirect, ProtectedStock, PublicAuthPage } from "./auth/AuthPages";

type Page = "stock" | "movements" | "reports" | "categories" | "notifications" | "audit" | "settings";

type AuditEvent = {
  id: number;
  action: string;
  responsible: string;
  date: string;
  category: "Permissões" | "Usuários" | "Categorias" | "Sistema";
  details: string;
};

const products = [
  { id: 1, name: "Scanner Zebra DS2208", code: "EQP-0142", category: "Equipamentos", sub: "Leitores", qty: 24, min: 8, price: 789.9, updated: "Hoje, 09:42", description: "Leitor de código de barras 2D com conexão USB." },
  { id: 2, name: "Etiqueta térmica 100x50", code: "SUP-0281", category: "Suprimentos", sub: "Etiquetas", qty: 6, min: 20, price: 38.5, updated: "Hoje, 08:15", description: "Rolo com 500 etiquetas adesivas para impressão térmica." },
  { id: 3, name: "Coletor de dados TC21", code: "EQP-0108", category: "Equipamentos", sub: "Coletores", qty: 0, min: 4, price: 2890, updated: "Ontem, 17:20", description: "Coletor móvel Android para operações logísticas." },
  { id: 4, name: "Bobina térmica 80mm", code: "SUP-0194", category: "Suprimentos", sub: "Bobinas", qty: 78, min: 15, price: 6.9, updated: "Ontem, 14:08", description: "Bobina de papel térmico para impressora de etiquetas." },
  { id: 5, name: "Impressora ZD230", code: "EQP-0237", category: "Equipamentos", sub: "Impressoras", qty: 3, min: 5, price: 1649, updated: "12 jun, 16:30", description: "Impressora desktop de etiquetas com resolução de 203 dpi." },
  { id: 6, name: "Ribbon cera 110x74", code: "SUP-0315", category: "Suprimentos", sub: "Ribbons", qty: 42, min: 12, price: 22.4, updated: "12 jun, 10:12", description: "Ribbon de cera para etiquetas de papel couchê." },
  { id: 7, name: "Balança industrial 150kg", code: "EQP-0092", category: "Equipamentos", sub: "Balanças", qty: 11, min: 3, price: 1280, updated: "11 jun, 11:04", description: "Balança plataforma digital para expedição." },
  { id: 8, name: "Lacre de segurança numerado", code: "SEG-0058", category: "Segurança", sub: "Lacres", qty: 1480, min: 300, price: 0.82, updated: "10 jun, 15:45", description: "Lacre plástico numerado para controle de carga." },
];

const movements = [
  { id: "MOV-2841", product: "Scanner Zebra DS2208", type: "Entrada", qty: 10, user: "Marina Costa", category: "Equipamentos", date: "14 jun 2025, 09:42", before: 14, after: 24 },
  { id: "MOV-2840", product: "Etiqueta térmica 100x50", type: "Saída", qty: 8, user: "Lucas Mendes", category: "Suprimentos", date: "14 jun 2025, 08:15", before: 14, after: 6 },
  { id: "MOV-2839", product: "Coletor de dados TC21", type: "Saída", qty: 1, user: "Marina Costa", category: "Equipamentos", date: "13 jun 2025, 17:20", before: 1, after: 0 },
  { id: "MOV-2838", product: "Bobina térmica 80mm", type: "Entrada", qty: 50, user: "João Vieira", category: "Suprimentos", date: "13 jun 2025, 14:08", before: 28, after: 78 },
  { id: "MOV-2837", product: "Impressora ZD230", type: "Ajuste", qty: 1, user: "Ana Martins", category: "Equipamentos", date: "12 jun 2025, 16:30", before: 4, after: 3 },
];

const alerts = [
  { id: 1, kind: "critical", title: "Produto sem estoque", text: "Coletor de dados TC21 chegou a zero unidades.", time: "Há 18 min", unread: true },
  { id: 2, kind: "warning", title: "Estoque abaixo do mínimo", text: "Etiqueta térmica 100x50 possui apenas 6 unidades.", time: "Há 1 h", unread: true },
  { id: 3, kind: "movement", title: "Entrada registrada", text: "10 unidades de Scanner Zebra DS2208 foram adicionadas.", time: "Há 2 h", unread: true },
  { id: 4, kind: "admin", title: "Permissões atualizadas", text: "O perfil Operador de estoque foi atualizado por Ana.", time: "Ontem, 16:45", unread: false },
  { id: 5, kind: "warning", title: "Estoque abaixo do mínimo", text: "Impressora ZD230 possui apenas 3 unidades.", time: "Ontem, 14:20", unread: false },
];

const initialAuditEvents: AuditEvent[] = [
  { id: 1, action: "Permissão atualizada", responsible: "Ana Martins", date: "14 jun 2025, 10:22", category: "Permissões", details: "Nível “Gestor de estoque”: Exportar relatórios alterado de Negado para Permitido." },
  { id: 2, action: "Novo usuário convidado", responsible: "Ana Martins", date: "13 jun 2025, 16:48", category: "Usuários", details: "Convite enviado para carlos.souza@onelog.com com o nível Operador." },
  { id: 3, action: "Subcategoria criada", responsible: "Marina Costa", date: "13 jun 2025, 11:15", category: "Categorias", details: "Subcategoria “Coletores” adicionada à categoria Equipamentos." },
  { id: 4, action: "Categoria renomeada", responsible: "Lucas Mendes", date: "12 jun 2025, 09:36", category: "Categorias", details: "Nome alterado de “Periféricos” para “Equipamentos”." },
  { id: 5, action: "Nível de acesso criado", responsible: "Ana Martins", date: "11 jun 2025, 14:05", category: "Permissões", details: "Criado o nível personalizado “Conferente”, com 4 permissões ativas." },
  { id: 6, action: "Preferência administrativa alterada", responsible: "Ana Martins", date: "10 jun 2025, 08:42", category: "Sistema", details: "Prazo padrão de alertas de estoque alterado de 7 para 10 dias." },
];

const nav: { id: Page; label: string; icon: string }[] = [
  { id: "stock", label: "Estoque", icon: "boxes" },
  { id: "movements", label: "Movimentações", icon: "swap" },
  { id: "reports", label: "Relatórios", icon: "chart" },
  { id: "categories", label: "Categorias", icon: "tag" },
  { id: "notifications", label: "Notificações", icon: "bell" },
  { id: "audit", label: "Auditoria", icon: "audit" },
  { id: "settings", label: "Configurações", icon: "settings" },
];

const titles: Record<Page, { title: string; subtitle: string }> = {
  stock: { title: "Estoque", subtitle: "Acompanhe e gerencie seus produtos" },
  movements: { title: "Histórico de movimentações", subtitle: "Rastreabilidade completa das operações" },
  reports: { title: "Relatórios", subtitle: "Analise o desempenho do seu estoque" },
  categories: { title: "Categorias", subtitle: "Organize a classificação dos produtos" },
  notifications: { title: "Central de notificações", subtitle: "Acompanhe alertas e atividades importantes" },
  audit: { title: "Auditoria", subtitle: "Consulte atividades e alterações administrativas" },
  settings: { title: "Configurações", subtitle: "Personalize o sistema, usuários e acessos" },
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    boxes: <><path d="m4 8 4-2 4 2-4 2-4-2Z"/><path d="m12 8 4-2 4 2-4 2-4-2ZM4 14l4-2 4 2-4 2-4-2Zm8 0 4-2 4 2-4 2-4-2Z"/><path d="M4 8v4m8-4v4m8-4v4M4 14v4l4 2 4-2v-4m0 0v4l4 2 4-2v-4"/></>,
    swap: <><path d="M7 7h11l-3-3m3 3-3 3"/><path d="M17 17H6l3 3m-3-3 3-3"/></>,
    chart: <><path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/></>,
    tag: <><path d="M20 13 13 20l-9-9V4h7l9 9Z"/><circle cx="8.5" cy="8.5" r="1"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1v.1h-4V21a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1-.4h-.1v-4H3A1.7 1.7 0 0 0 4.55 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1v-.1h4V3A1.7 1.7 0 0 0 15.4 4a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.2.4.6.8 1 1 .3.2.7.3 1 .3h.1v4h-.1a1.7 1.7 0 0 0-2 1Z"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>, search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    moon: <path d="M20 15.2A8 8 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z"/>, sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
    plus: <path d="M12 5v14M5 12h14"/>, filter: <path d="M4 5h16l-6 7v5l-4 2v-7L4 5Z"/>, sort: <path d="M8 6h12M8 12h8M8 18h4M4 4v16m0 0-2-2m2 2 2-2"/>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>, chevron: <path d="m9 18 6-6-6-6"/>, down: <path d="m6 9 6 6 6-6"/>,
    package: <><path d="m4 7 8-4 8 4-8 4-8-4Z"/><path d="M4 7v10l8 4 8-4V7M12 11v10"/></>, alert: <><path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5m0 3h.01"/></>,
    money: <><circle cx="12" cy="12" r="9"/><path d="M16 8.5c-.7-.8-1.8-1.2-3-1.2-1.7 0-3 1-3 2.3 0 3.5 6 1.5 6 5 0 1.3-1.3 2.4-3 2.4-1.4 0-2.7-.5-3.5-1.5M13 5.5v13"/></>,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16"/></>, calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>, audit: <><path d="M9 5H6a2 2 0 0 0-2 2v13h14v-5"/><path d="m9 13 2 2 9-9-2-2-9 9Z"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>, check: <path d="m5 12 4 4L19 6"/>, arrow: <path d="M5 12h14m-5-5 5 5-5 5"/>,
    trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/></>,
    logout: <><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.package}</svg>;
}

function Button({ children, variant = "primary", icon, onClick }: { children: React.ReactNode; variant?: string; icon?: string; onClick?: () => void }) {
  return <button className={`btn btn-${variant}`} onClick={onClick}>{icon && <Icon name={icon} size={18}/>}<span>{children}</span></button>;
}

function Status({ qty, min }: { qty: number; min: number }) {
  const type = qty === 0 ? "critical" : qty <= min ? "low" : "normal";
  return <span className={`status status-${type}`}><i/>{type === "critical" ? "Sem estoque" : type === "low" ? "Estoque baixo" : "Normal"}</span>;
}

function StockPage({ onProduct, toast, readOnly }: { onProduct: (p: typeof products[0]) => void; toast: (s: string) => void; readOnly: boolean }) {
  const [category, setCategory] = useState("Todas");
  const [status, setStatus] = useState("Todos");
  const [sort, setSort] = useState("Nome");
  const [view, setView] = useState<"ready" | "loading" | "error">("ready");
  const visible = useMemo(() => products.filter(p => (category === "Todas" || p.category === category) && (status === "Todos" || (status === "Crítico" ? p.qty === 0 : status === "Baixo" ? p.qty > 0 && p.qty <= p.min : p.qty > p.min))).sort((a,b) => sort === "Quantidade" ? a.qty-b.qty : sort === "Preço" ? a.price-b.price : a.name.localeCompare(b.name)), [category, status, sort]);
  return <div className="page-stack">
    <section className="stats-grid">
      <Stat icon="package" label="Produtos cadastrados" value="248" note="+12 neste mês" tone="plum"/>
      <Stat icon="alert" label="Estoque baixo" value="08" note="3 exigem atenção" tone="sand"/>
      <Stat icon="boxes" label="Sem estoque" value="03" note="Reposição necessária" tone="red"/>
      <Stat icon="money" label="Valor em estoque" value="R$ 428,6 mil" note="+4,8% vs. mês anterior" tone="green"/>
    </section>
    <section className="panel">
      <div className="panel-head">
        <div><h2>Produtos em estoque</h2><p>{visible.length} de 248 produtos exibidos</p></div>
        {!readOnly && <div className="actions"><Button variant="secondary" icon="swap" onClick={() => toast("Nova movimentação iniciada")}>Movimentar</Button><Button icon="plus" onClick={() => toast("Formulário de novo produto aberto")}>Novo produto</Button></div>}
      </div>
      <div className="toolbar">
        <div className="filter-group">
          <label><Icon name="filter" size={17}/><select value={category} onChange={e=>setCategory(e.target.value)}><option>Todas</option><option>Equipamentos</option><option>Suprimentos</option><option>Segurança</option></select></label>
          <label><span className="filter-label">Status</span><select value={status} onChange={e=>setStatus(e.target.value)}><option>Todos</option><option>Normal</option><option>Baixo</option><option>Crítico</option></select></label>
        </div>
        <label className="sort"><Icon name="sort" size={17}/><select value={sort} onChange={e=>setSort(e.target.value)}><option>Nome</option><option>Quantidade</option><option>Preço</option></select></label>
      </div>
      {view === "loading" ? <State title="Carregando produtos..." text="Estamos atualizando os dados do seu estoque."/> : view === "error" ? <State title="Não foi possível carregar" text="Verifique sua conexão e tente novamente." action={() => setView("ready")}/> :
      visible.length === 0 ? <State title="Nenhum produto encontrado" text="Ajuste os filtros para visualizar outros itens."/> :
      <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Categoria</th><th>Disponível</th><th>Preço unitário</th><th>Situação</th><th>Atualização</th><th/></tr></thead>
      <tbody>{visible.map(p=><tr key={p.id} onClick={()=>onProduct(p)}><td><div className="product-cell"><span className="product-thumb"><Icon name="package" size={20}/></span><div><strong>{p.name}</strong><small>{p.code}</small></div></div></td><td><span>{p.category}</span><small>{p.sub}</small></td><td><strong className={p.qty <= p.min ? "danger-text" : ""}>{p.qty}</strong> <span className="muted">un.</span></td><td>{p.price.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</td><td><Status qty={p.qty} min={p.min}/></td><td className="muted">{p.updated}</td><td><button className="icon-btn"><Icon name="more"/></button></td></tr>)}</tbody></table></div>}
      <div className="pagination"><span>Mostrando 1–{visible.length} de 248</span><div><button disabled>Anterior</button><button className="active">1</button><button>2</button><button>3</button><button>Próxima</button></div></div>
    </section>
  </div>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<PublicAuthPage mode="login" />} />
      <Route path="/cadastro" element={<PublicAuthPage mode="register" />} />
      <Route path="/estoque" element={<ProtectedStock><StockDashboard /></ProtectedStock>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function Stat({ icon, label, value, note, tone }: { icon:string; label:string; value:string; note:string; tone:string }) {
  return <article className="stat"><span className={`stat-icon ${tone}`}><Icon name={icon}/></span><div><p>{label}</p><strong>{value}</strong><small>{note}</small></div></article>
}

function State({ title, text, action }: { title:string; text:string; action?:()=>void }) {
  return <div className="empty-state"><span><Icon name="package" size={28}/></span><h3>{title}</h3><p>{text}</p>{action&&<Button variant="secondary" onClick={action}>Tentar novamente</Button>}</div>
}

function MovementsPage({ onMovement }: { onMovement:(m:typeof movements[0])=>void }) {
  const [type,setType]=useState("Todos");
  const filtered=movements.filter(m=>type==="Todos"||m.type===type);
  return <div className="page-stack">
    <div className="info-strip"><Icon name="shield"/><div><strong>Histórico protegido</strong><span>As movimentações são imutáveis. Correções geram um novo registro de auditoria.</span></div></div>
    <section className="panel">
      <div className="panel-head"><div><h2>Movimentações recentes</h2><p>Registro completo de entradas, saídas e ajustes</p></div><Button variant="secondary" icon="download">Exportar</Button></div>
      <div className="toolbar movement-filters">
        <label><span className="filter-label">Tipo</span><select value={type} onChange={e=>setType(e.target.value)}><option>Todos</option><option>Entrada</option><option>Saída</option><option>Ajuste</option></select></label>
        <label><Icon name="calendar" size={17}/><span>01 jun — 14 jun 2025</span></label>
        <label><span className="filter-label">Categoria</span><select><option>Todas as categorias</option><option>Equipamentos</option><option>Suprimentos</option></select></label>
        <button className="text-button">Limpar filtros</button>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Movimentação</th><th>Produto</th><th>Tipo</th><th>Quantidade</th><th>Responsável</th><th>Data e horário</th><th>Saldo</th></tr></thead>
      <tbody>{filtered.map(m=><tr key={m.id} onClick={()=>onMovement(m)}><td><strong>{m.id}</strong></td><td><strong>{m.product}</strong><small>{m.category}</small></td><td><span className={`movement ${m.type.toLowerCase()}`}>{m.type}</span></td><td><strong>{m.type==="Saída"?"−":"+"}{m.qty} un.</strong></td><td>{m.user}</td><td className="muted">{m.date}</td><td><span className="balance">{m.before} <Icon name="arrow" size={14}/> <strong>{m.after}</strong></span></td></tr>)}</tbody></table></div>
    </section>
  </div>
}

function ReportsPage({ toast }: { toast:(s:string)=>void }) {
  const [report,setReport]=useState("Estoque atual");
  return <div className="page-stack">
    <section className="report-picker">
      {["Estoque atual","Movimentações","Financeiro","Estoque baixo","Por categoria"].map((r,i)=><button key={r} className={report===r?"selected":""} onClick={()=>setReport(r)}><Icon name={["boxes","swap","money","alert","chart"][i]}/><span>{r}</span>{report===r&&<Icon name="check" size={16}/>}</button>)}
    </section>
    <section className="panel report-panel">
      <div className="panel-head"><div><span className="eyebrow">VISUALIZAÇÃO DO RELATÓRIO</span><h2>{report}</h2><p>Posição consolidada em 14 de junho de 2025</p></div><div className="actions"><Button variant="secondary" onClick={()=>toast("Arquivo CSV gerado")}>CSV</Button><Button variant="secondary" onClick={()=>toast("Arquivo XLSX gerado")}>XLSX</Button><Button icon="download" onClick={()=>toast("Relatório PDF gerado")}>Exportar PDF</Button></div></div>
      <div className="report-kpis"><div><span>Itens em estoque</span><strong>7.842</strong><small>em 248 produtos</small></div><div><span>Valor total</span><strong>R$ 428.640</strong><small className="positive">+4,8% no período</small></div><div><span>Giro médio</span><strong>3,4x</strong><small>últimos 30 dias</small></div></div>
      <div className="chart-area"><div className="chart-head"><div><h3>Valor por categoria</h3><p>Distribuição do valor total armazenado</p></div><span>Últimos 6 meses <Icon name="down" size={14}/></span></div>
        <div className="bar-chart">{[42,58,49,72,64,88].map((h,i)=><div key={i}><div className="bar" style={{height:`${h}%`}}/><span>{["Jan","Fev","Mar","Abr","Mai","Jun"][i]}</span></div>)}</div>
        <div className="legend"><span><i className="l1"/>Equipamentos 62%</span><span><i className="l2"/>Suprimentos 24%</span><span><i className="l3"/>Segurança 14%</span></div>
      </div>
    </section>
  </div>
}

function CategoriesPage({ navigate, confirm, readOnly }: { navigate:()=>void; confirm:(title:string,text:string)=>void; readOnly:boolean }) {
  const cats=[{name:"Equipamentos",count:86,subs:["Leitores (18)","Coletores (24)","Impressoras (31)","Balanças (13)"],color:"#713E5A"},{name:"Suprimentos",count:142,subs:["Etiquetas (56)","Bobinas (42)","Ribbons (44)"],color:"#63A375"},{name:"Segurança",count:20,subs:["Lacres (12)","EPIs (8)"],color:"#D57A66"}];
  return <div className="page-stack"><div className="page-actions"><span>3 categorias · 9 subcategorias</span>{!readOnly&&<Button icon="plus">Nova categoria</Button>}</div><div className="category-grid">{cats.map(c=><article className="category-card" key={c.name}><div className="category-head"><span className="cat-icon" style={{color:c.color,background:`${c.color}18`}}><Icon name="tag"/></span><div><h3>{c.name}</h3><p>{c.count} produtos associados</p></div>{!readOnly&&<button className="icon-btn"><Icon name="more"/></button>}</div><div className="sub-list">{c.subs.map(s=><button key={s} onClick={navigate}><span>{s}</span><Icon name="chevron" size={16}/></button>)}</div><div className="category-foot"><button onClick={navigate}>Ver produtos</button>{!readOnly&&<button onClick={()=>confirm("Não é possível excluir esta categoria",`${c.count} produtos ainda estão associados. Transfira-os para outra categoria antes de excluir.`)}>Excluir</button>}</div></article>)}</div>
    <div className="info-strip neutral"><Icon name="alert"/><div><strong>Exclusão protegida</strong><span>Categorias com produtos associados não podem ser excluídas. Transfira os itens antes de continuar.</span></div></div>
  </div>
}

function NotificationsPage({ items, setItems, confirm, toast }: {
  items: typeof alerts;
  setItems: React.Dispatch<React.SetStateAction<typeof alerts>>;
  confirm: (title:string,text:string,onConfirm:()=>void,label?:string)=>void;
  toast: (text:string)=>void;
}) {
  const [menu,setMenu]=useState<number|null>(null);
  const [tab,setTab]=useState<"all"|"unread"|"critical">("all");
  const unread=items.filter(n=>n.unread).length;
  const visible=items.filter(n=>tab==="all"||(tab==="unread"?n.unread:n.kind==="critical"));
  const markAll=()=>{setItems(current=>current.map(n=>({...n,unread:false})));toast("Todas as notificações foram marcadas como lidas")};
  const remove=(id:number)=>confirm("Deletar notificação?","Esta notificação será removida permanentemente e não poderá ser recuperada.",()=>{setItems(current=>current.filter(n=>n.id!==id));toast("Notificação deletada")},"Deletar");
  const removeAll=()=>confirm("Deletar todas as notificações?",`As ${items.length} notificações serão removidas permanentemente. Esta ação não pode ser desfeita.`,()=>{setItems([]);toast("Todas as notificações foram deletadas")},"Deletar todas");
  return <section className="panel notifications-panel">
    <div className="panel-head notice-head"><div><h2>Todas as notificações</h2><p>{unread} {unread===1?"notificação não lida":"notificações não lidas"}</p></div>
      <div className="notice-bulk"><Button variant="secondary" icon="check" onClick={markAll}>Marcar todas como lidas</Button><Button variant="danger" icon="trash" onClick={removeAll}>Deletar todas</Button></div>
    </div>
    <div className="notice-tabs"><button className={tab==="all"?"active":""} onClick={()=>setTab("all")}>Todas <span>{items.length}</span></button><button className={tab==="unread"?"active":""} onClick={()=>setTab("unread")}>Não lidas <span>{unread}</span></button><button className={tab==="critical"?"active":""} onClick={()=>setTab("critical")}>Críticas <span>{items.filter(n=>n.kind==="critical").length}</span></button></div>
    {visible.length===0?<State title={items.length?"Nenhuma notificação neste filtro":"Tudo limpo por aqui"} text={items.length?"Selecione outra visualização para ver suas notificações.":"Novas notificações aparecerão nesta central."}/>:
    <div className="notice-list">{visible.map(n=><article key={n.id} className={n.unread?"unread":""}>
      <button className="notice-main" onClick={()=>setItems(current=>current.map(x=>x.id===n.id?{...x,unread:false}:x))}>
        <span className={`notice-icon ${n.kind}`}><Icon name={n.kind==="movement"?"swap":n.kind==="admin"?"shield":"alert"}/></span>
        <div><div><strong>{n.title}</strong>{n.unread&&<i/>}</div><p>{n.text}</p><small>{n.time}</small></div>
      </button>
      <div className="notice-menu-wrap"><button className="icon-btn notice-more" onClick={()=>setMenu(menu===n.id?null:n.id)} aria-label="Ações da notificação"><Icon name="more"/></button>
        {menu===n.id&&<div className="context-menu"><button disabled={!n.unread} onClick={()=>{setItems(current=>current.map(x=>x.id===n.id?{...x,unread:false}:x));setMenu(null);toast("Notificação marcada como lida")}}><Icon name="check" size={16}/>Marcar como lida</button><button className="danger" onClick={()=>{setMenu(null);remove(n.id)}}><Icon name="trash" size={16}/>Deletar notificação</button></div>}
      </div>
    </article>)}</div>}
  </section>
}

function AuditPage({ events }: { events: AuditEvent[] }) {
  const [category,setCategory]=useState("Todas");
  const [period,setPeriod]=useState("Últimos 30 dias");
  const filtered=events.filter(e=>category==="Todas"||e.category===category);
  return <div className="page-stack">
    <section className="audit-summary">
      <div><span className="stat-icon plum"><Icon name="audit"/></span><p>Eventos registrados<strong>{events.length}</strong><small>trilha preservada</small></p></div>
      <div><span className="stat-icon green"><Icon name="users"/></span><p>Usuários ativos<strong>5</strong><small>no período</small></p></div>
      <div><span className="stat-icon sand"><Icon name="shield"/></span><p>Alterações sensíveis<strong>{events.filter(e=>e.category==="Permissões").length}</strong><small>permissões e acessos</small></p></div>
    </section>
    <section className="panel">
      <div className="panel-head"><div><h2>Registro de atividades</h2><p>Eventos administrativos são preservados e não podem ser alterados</p></div><Button variant="secondary" icon="download">Exportar registro</Button></div>
      <div className="toolbar audit-filters"><label><Icon name="filter" size={17}/><select value={category} onChange={e=>setCategory(e.target.value)}><option>Todas</option><option>Permissões</option><option>Usuários</option><option>Categorias</option><option>Sistema</option></select></label><label><Icon name="calendar" size={17}/><select value={period} onChange={e=>setPeriod(e.target.value)}><option>Últimos 30 dias</option><option>Últimos 7 dias</option><option>Hoje</option></select></label><span>{filtered.length} eventos encontrados</span></div>
      <div className="table-wrap"><table className="audit-table"><thead><tr><th>Ação realizada</th><th>Responsável</th><th>Data e horário</th><th>Detalhes</th></tr></thead><tbody>{filtered.map(event=><tr key={event.id}><td><div className="audit-action"><span><Icon name="audit" size={17}/></span><div><strong>{event.action}</strong><small>{event.category}</small></div></div></td><td><div className="audit-user"><span className="avatar small">{event.responsible.split(" ").map(n=>n[0]).join("").slice(0,2)}</span><strong>{event.responsible}</strong></div></td><td className="muted">{event.date}</td><td className="audit-details">{event.details}</td></tr>)}</tbody></table></div>
    </section>
  </div>
}

function SettingsPage({ theme, toggleTheme, confirm, onAudit, toast }: { theme:string; toggleTheme:()=>void; confirm:(a:string,b:string,onConfirm?:()=>void)=>void; onAudit:(action:string,category:AuditEvent["category"],details:string)=>void; toast:(s:string)=>void }) {
  const [tab,setTab]=useState("Aparência");
  return <div className="settings-layout"><aside>{["Aparência","Usuários","Níveis de acesso"].map((t,i)=><button className={tab===t?"active":""} onClick={()=>setTab(t)} key={t}><Icon name={["sun","users","shield"][i]} size={18}/>{t}</button>)}</aside>
    <section className="panel settings-content">
      {tab==="Aparência"&&<><div className="settings-title"><h2>Personalização da interface</h2><p>Escolha como o OneLog deve aparecer para você.</p></div><h3>Tema da interface</h3><div className="theme-options"><button className={theme==="light"?"selected":""} onClick={()=>theme!=="light"&&toggleTheme()}><div className="theme-preview light-preview"><i/><span/><span/></div><strong>Claro</strong><small>Ideal para ambientes iluminados</small></button><button className={theme==="dark"?"selected":""} onClick={()=>theme!=="dark"&&toggleTheme()}><div className="theme-preview dark-preview"><i/><span/><span/></div><strong>Escuro</strong><small>Confortável em baixa luz</small></button></div><div className="setting-row"><div><strong>Layout compacto</strong><p>Reduz o espaçamento das tabelas e listagens.</p></div><button className="switch"><i/></button></div></>}
      {tab==="Usuários"&&<><div className="settings-title action-title"><div><h2>Usuários e contribuidores</h2><p>Gerencie quem tem acesso ao seu workspace.</p></div><Button icon="plus" onClick={()=>{onAudit("Novo usuário convidado","Usuários","Convite enviado para novo.usuario@onelog.com com o nível Operador.");toast("Convite enviado e registrado na auditoria")}}>Convidar usuário</Button></div><div className="user-list">{[["Ana Martins","ana@onelog.com","Administradora","AM"],["Marina Costa","marina@onelog.com","Gestora de estoque","MC"],["Lucas Mendes","lucas@onelog.com","Operador","LM"]].map(u=><div key={u[0]}><span className="avatar small">{u[3]}</span><div><strong>{u[0]}</strong><small>{u[1]}</small></div><span className="role">{u[2]}</span><button className="icon-btn"><Icon name="more"/></button></div>)}</div></>}
      {tab==="Níveis de acesso"&&<><div className="settings-title action-title"><div><h2>Níveis de acesso</h2><p>Crie perfis personalizados e defina permissões individuais.</p></div><Button icon="plus" onClick={()=>{onAudit("Nível de acesso criado","Permissões","Criado novo nível personalizado, inicialmente sem permissões ativas.");toast("Novo nível registrado na auditoria")}}>Novo nível</Button></div><div className="permissions"><div className="permission-head"><strong>Gestor de estoque</strong><span>3 usuários</span><button>Editar nome</button></div>{["Visualizar produtos","Criar e editar produtos","Registrar movimentações","Exportar relatórios","Gerenciar categorias","Administrar usuários"].map((p,i)=><label key={p}><span>{p}<small>{i<2?"Acesso operacional":"Permissão administrativa"}</small></span><input type="checkbox" defaultChecked={i<5} onChange={e=>{const checked=e.target.checked;confirm("Alterar permissões?",`A permissão “${p}” será atualizada para todos os usuários deste nível.`,()=>onAudit("Permissão atualizada","Permissões",`Nível “Gestor de estoque”: ${p} alterado de ${checked?"Negado para Permitido":"Permitido para Negado"}.`))}}/></label>)}</div></>}
    </section>
  </div>
}

function CommandPalette({ open, close, select }: { open:boolean; close:()=>void; select:(p:typeof products[0])=>void }) {
  const [query,setQuery]=useState(""); const [active,setActive]=useState(0); const input=useRef<HTMLInputElement>(null);
  const results=products.filter(p=>`${p.name} ${p.code} ${p.description}`.toLowerCase().includes(query.toLowerCase()));
  useEffect(()=>{if(open){setQuery("");setActive(0);setTimeout(()=>input.current?.focus(),20)}},[open]);
  useEffect(()=>{const fn=(e:KeyboardEvent)=>{if(!open)return;if(e.key==="ArrowDown"){e.preventDefault();setActive(a=>Math.min(a+1,results.length-1))}if(e.key==="ArrowUp"){e.preventDefault();setActive(a=>Math.max(a-1,0))}if(e.key==="Enter"&&results[active])select(results[active])};window.addEventListener("keydown",fn);return()=>window.removeEventListener("keydown",fn)},[open,results,active,select]);
  if(!open)return null;
  return <div className="overlay" onMouseDown={close}><div className="command" onMouseDown={e=>e.stopPropagation()}><div className="command-input"><Icon name="search"/><input ref={input} value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} placeholder="Busque por nome, código ou descrição..."/><kbd>ESC</kbd></div>
    <div className="command-body">{!query?<><div className="command-hint"><span><Icon name="search" size={26}/></span><h3>Encontre qualquer produto</h3><p>Digite um nome, código ou descrição para começar.</p></div><p className="command-label">ACESSADOS RECENTEMENTE</p>{products.slice(0,3).map((p,i)=><Result key={p.id} p={p} active={i===active} select={select}/>)}</>:results.length?<><p className="command-label">{results.length} RESULTADOS ENCONTRADOS</p>{results.map((p,i)=><Result key={p.id} p={p} active={i===active} select={select}/>)}</>:<div className="command-hint"><span><Icon name="package" size={26}/></span><h3>Nenhum produto encontrado</h3><p>Tente buscar por outro nome, código ou descrição.</p></div>}</div>
    <div className="command-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>↵</kbd> selecionar</span><span><kbd>esc</kbd> fechar</span></div></div></div>
}

function Result({p,active,select}:{p:typeof products[0];active:boolean;select:(p:typeof products[0])=>void}) {
  return <button className={`search-result ${active?"active":""}`} onClick={()=>select(p)}><span className="product-thumb"><Icon name="package"/></span><div><strong>{p.name}</strong><small>{p.code} · {p.category}</small></div><div className="result-stock"><strong className={p.qty<=p.min?"danger-text":""}>{p.qty} un.</strong><Status qty={p.qty} min={p.min}/></div><Icon name="chevron" size={17}/></button>
}

function Modal({ title, children, close }: { title:string; children:React.ReactNode; close:()=>void }) {
  return <div className="overlay" onMouseDown={close}><div className="modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">ONELOG</span><h2>{title}</h2></div><button className="icon-btn" onClick={close}><Icon name="close"/></button></div>{children}</div></div>
}

function StockDashboard() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return <StockDashboardContent user={user} logout={logout}/>;
}

function StockDashboardContent({ user, logout }: { user: AuthUser; logout: () => Promise<void> }) {
  const navigateTo = useNavigate();
  const isAdmin = user.role === "admin";
  const [page,setPage]=useState<Page>("stock"), [collapsed,setCollapsed]=useState(false), [mobile,setMobile]=useState(false);
  const [theme,setTheme]=useState("light"), [command,setCommand]=useState(false), [product,setProduct]=useState<typeof products[0]|null>(null), [movement,setMovement]=useState<typeof movements[0]|null>(null);
  const [notifications,setNotifications]=useState(alerts), [auditEvents,setAuditEvents]=useState<AuditEvent[]>(initialAuditEvents);
  const [confirmation,setConfirmation]=useState<{title:string;text:string;onConfirm?:()=>void;label?:string}|null>(null), [toast,setToast]=useState("");
  const unreadCount=notifications.filter(n=>n.unread).length;
  const notify=(s:string)=>{setToast(s);setTimeout(()=>setToast(""),2800)};
  const askConfirmation=(title:string,text:string,onConfirm?:()=>void,label?:string)=>setConfirmation({title,text,onConfirm,label});
  const recordAudit=(action:string,category:AuditEvent["category"],details:string)=>setAuditEvents(current=>[{id:Date.now(),action,responsible:"Ana Martins",date:new Date().toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}),category,details},...current]);
  const signOut=()=>{void logout().then(()=>navigateTo("/login")).catch(reason=>notify(reason instanceof Error?reason.message:"Não foi possível encerrar a sessão."))};
  useEffect(()=>{document.documentElement.dataset.theme=theme},[theme]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes((e.target as HTMLElement).tagName)){e.preventDefault();setCommand(true)}if(e.key==="Escape"){setCommand(false);setProduct(null);setMovement(null)}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[]);
  const navigate=(p:Page)=>{setPage(p);setMobile(false)};
  return <div className={`app ${collapsed?"is-collapsed":""}`}>
    {mobile&&<div className="mobile-scrim" onClick={()=>setMobile(false)}/>}
    <aside className={`sidebar ${mobile?"mobile-open":""}`}>
      <div className="brand">
        <span className="brand-mark"><img src={oneLogIcon} alt=""/></span>
        <strong>OneLog</strong>
        <button onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed ? "Expandir menu" : "Recolher menu"} title={collapsed ? "Expandir menu" : "Recolher menu"}>
          <img src={sidebarToggleIcon} alt=""/>
        </button>
      </div>
      <nav><p>MENU PRINCIPAL</p>{nav.filter(n=>n.id!=="settings"&&(isAdmin||n.id!=="audit")).map(n=><button key={n.id} className={page===n.id?"active":""} onClick={()=>navigate(n.id)} title={n.label}><Icon name={n.icon}/><span>{n.label}</span>{n.id==="notifications"&&unreadCount>0&&<i className="nav-count">{unreadCount}</i>}</button>)}</nav>
      <div className="sidebar-bottom">{isAdmin&&<button className={page==="settings"?"active":""} onClick={()=>navigate("settings")}><Icon name="settings"/><span>Configurações</span></button>}<div className="workspace"><span>{user.organization.name.slice(0,1).toUpperCase()}</span><div><strong>{user.organization.name}</strong><small>{isAdmin?"Administrador":"Espectador"}</small></div><Icon name="down" size={15}/></div></div>
    </aside>
    <main>
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={()=>setMobile(true)}><Icon name="menu"/></button>
        <div className="title"><h1>{titles[page].title}</h1><p>{titles[page].subtitle}</p></div>
        <div className="header-actions"><button className="search-trigger" onClick={()=>setCommand(true)}><Icon name="search" size={18}/><span>Pesquisar produtos</span><kbd>/</kbd></button><button className="icon-btn" onClick={()=>setTheme(theme==="light"?"dark":"light")} aria-label="Alternar tema"><Icon name={theme==="light"?"moon":"sun"}/></button><button className="icon-btn notification-button" onClick={()=>navigate("notifications")} aria-label={`${unreadCount} notificações não lidas`}><Icon name="bell"/>{unreadCount>0&&<i/>}</button><span className="separator"/><div className="profile"><span className="avatar">{user.name.split(" ").map(part=>part[0]).slice(0,2).join("").toUpperCase()}</span><span><strong>{user.name}</strong><small>{isAdmin?"Administrador":"Espectador"}</small></span></div><button className="icon-btn" onClick={signOut} aria-label="Sair da conta" title="Sair da conta"><Icon name="logout"/></button></div>
      </header>
      <div className="content">
        {page==="stock"&&<StockPage onProduct={setProduct} toast={notify} readOnly={!isAdmin}/>}
        {page==="movements"&&<MovementsPage onMovement={setMovement}/>}
        {page==="reports"&&<ReportsPage toast={notify}/>}
        {page==="categories"&&<CategoriesPage navigate={()=>navigate("stock")} confirm={(title,text)=>askConfirmation(title,text)} readOnly={!isAdmin}/>}
        {page==="notifications"&&<NotificationsPage items={notifications} setItems={setNotifications} confirm={askConfirmation} toast={notify}/>}
        {page==="audit"&&isAdmin&&<AuditPage events={auditEvents}/>}
        {page==="settings"&&isAdmin&&<SettingsPage theme={theme} toggleTheme={()=>setTheme(theme==="light"?"dark":"light")} confirm={askConfirmation} onAudit={recordAudit} toast={notify}/>}
      </div>
    </main>
    <CommandPalette open={command} close={()=>setCommand(false)} select={p=>{setCommand(false);setProduct(p)}}/>
    {product&&<Modal title={product.name} close={()=>setProduct(null)}><div className="detail-hero"><span><Icon name="package" size={30}/></span><div><p>{product.code}</p><Status qty={product.qty} min={product.min}/></div></div><p className="detail-description">{product.description}</p><div className="detail-grid"><div><span>Categoria</span><strong>{product.category}</strong></div><div><span>Subcategoria</span><strong>{product.sub}</strong></div><div><span>Quantidade</span><strong>{product.qty} unidades</strong></div><div><span>Preço unitário</span><strong>{product.price.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</strong></div></div><div className="modal-actions"><Button variant="secondary" onClick={()=>setProduct(null)}>Fechar</Button><Button icon="swap" onClick={()=>{setProduct(null);notify("Movimentação iniciada")}}>Movimentar estoque</Button></div></Modal>}
    {movement&&<Modal title={`Movimentação ${movement.id}`} close={()=>setMovement(null)}><div className="movement-detail"><div><span>Produto</span><strong>{movement.product}</strong></div><div><span>Tipo</span><strong className={`movement ${movement.type.toLowerCase()}`}>{movement.type}</strong></div><div><span>Quantidade movimentada</span><strong>{movement.qty} unidades</strong></div><div><span>Responsável</span><strong>{movement.user}</strong></div><div><span>Data e horário</span><strong>{movement.date}</strong></div><div><span>Categoria</span><strong>{movement.category}</strong></div></div><div className="balance-card"><span>Saldo anterior<strong>{movement.before}</strong></span><Icon name="arrow"/><span>Saldo atual<strong>{movement.after}</strong></span></div><div className="audit-note"><Icon name="shield" size={18}/>Registro verificado e preservado na trilha de auditoria.</div></Modal>}
    {confirmation&&<Modal title={confirmation.title} close={()=>setConfirmation(null)}><div className="confirm-content"><span><Icon name="alert" size={26}/></span><p>{confirmation.text}</p></div><div className="modal-actions"><Button variant="secondary" onClick={()=>setConfirmation(null)}>Cancelar</Button><Button variant={confirmation.label?.startsWith("Deletar")?"danger":"primary"} onClick={()=>{confirmation.onConfirm?.();setConfirmation(null);if(!confirmation.onConfirm)notify("Alteração confirmada")}}>{confirmation.label||"Confirmar"}</Button></div></Modal>}
    {toast&&<div className="toast"><span><Icon name="check" size={17}/></span>{toast}</div>}
    <button className="mobile-search" onClick={()=>setCommand(true)} aria-label="Pesquisar"><Icon name="search"/></button>
  </div>
}
