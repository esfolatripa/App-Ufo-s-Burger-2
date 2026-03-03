import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  LayoutDashboard, ShoppingBag, PlusCircle, UtensilsCrossed, Users,
  Sun, Moon, Search, Edit3, Trash2, Eye, X, Plus, Minus,
  TrendingUp, DollarSign, Star, Package, Upload, Menu as MenuIcon,
  ArrowLeft, Clock, MapPin, Phone, Calendar, FileText, ChevronRight,
  CreditCard, Banknote, BarChart3, ChevronLeft
} from 'lucide-react';
import type { Page, MenuItem, Cliente, Pedido, StatusPedido, FormaPagamento } from './types';
import {
  seedMenuIfEmpty, getMenuItems, addMenuItem, updateMenuItem, deleteMenuItem,
  getClientes, addCliente, updateCliente, deleteCliente, findClienteByNome,
  getPedidos, addPedido, updatePedido, updatePedidoStatus, deletePedido, getPedidoById,
  getDashboardMetrics, getTheme, setTheme as saveTheme,
  getCoverImage, setCoverImage,
  getDailyReport, getAvailableDates,
} from './store/database';
// DailyReport type is used via getDailyReport function
import { ToastContainer, showToast } from './components/Toast';

// ─── Helpers ───
const formatCurrency = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const formatDate = (d: string) => {
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};
const formatDateFull = (d: string) => {
  const date = new Date(d + 'T12:00:00');
  return date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};
const todayISO = () => new Date().toISOString().split('T')[0];
const todayFormatted = () => {
  const d = new Date();
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};

const STATUS_COLORS: Record<StatusPedido, string> = {
  'Pendente': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'Em Produção': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Entregue': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Cancelado': 'bg-red-500/20 text-red-400 border-red-500/30',
};
const STATUS_COLORS_LIGHT: Record<StatusPedido, string> = {
  'Pendente': 'bg-yellow-100 text-yellow-700 border-yellow-300',
  'Em Produção': 'bg-blue-100 text-blue-700 border-blue-300',
  'Entregue': 'bg-green-100 text-green-700 border-green-300',
  'Cancelado': 'bg-red-100 text-red-700 border-red-300',
};

// ─── Main App ───
export default function App() {
  const [isDark, setIsDark] = useState(() => getTheme() === 'dark');
  const [page, setPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingPedidoId, setEditingPedidoId] = useState<string | null>(null);
  const [dailyReportDate, setDailyReportDate] = useState<string>(todayISO());
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  useEffect(() => { seedMenuIfEmpty(); }, []);
  useEffect(() => { saveTheme(isDark ? 'dark' : 'light'); }, [isDark]);

  const navigateTo = useCallback((p: Page, extra?: string) => {
    if (p === 'editar-pedido' && extra) setEditingPedidoId(extra);
    if (p === 'relatorio-diario' && extra) setDailyReportDate(extra);
    else if (p === 'relatorio-diario') setDailyReportDate(todayISO());
    setPage(p);
    setSidebarOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const bg = isDark ? 'bg-ufo-dark' : 'bg-ufo-light';
  const text = isDark ? 'text-ufo-light' : 'text-ufo-dark';

  const navItems: [Page, string, typeof LayoutDashboard][] = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['pedidos', 'Pedidos', ShoppingBag],
    ['novo-pedido', 'Novo Pedido', PlusCircle],
    ['relatorio-diario', 'Relatório Diário', BarChart3],
    ['cardapio', 'Cardápio', UtensilsCrossed],
    ['clientes', 'Clientes', Users],
  ];

  return (
    <div className={`min-h-screen ${bg} ${text} transition-colors duration-300`}>
      <ToastContainer isDark={isDark} />

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 border-b backdrop-blur-md"
        style={{ 
          backgroundColor: isDark ? 'rgba(53,54,54,0.95)' : 'rgba(246,247,227,0.95)',
          borderColor: isDark ? '#414242' : '#d0d1b8'
        }}>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 btn-press rounded-lg">
          <MenuIcon size={22} />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xl">🛸</span>
          <span className="font-bold text-base">Ufo's Burger</span>
        </div>
        <ThemeToggle isDark={isDark} setIsDark={setIsDark} />
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/50 z-40 transition-opacity" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-64 z-50 transition-transform duration-300 border-r flex flex-col ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 ${
        isDark ? 'bg-ufo-dark border-ufo-dark-card' : 'bg-white border-gray-200'
      }`}>
        <div className="p-5 border-b flex items-center gap-3" style={{ borderColor: isDark ? '#414242' : '#d0d1b8' }}>
          <span className="text-3xl">🛸</span>
          <div>
            <h1 className="font-bold text-lg leading-tight">Ufo's Burger</h1>
            <p className="text-xs text-ufo-secondary">Sistema de Gestão</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(([p, label, Icon]) => (
            <button
              key={p}
              onClick={() => navigateTo(p)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 btn-press ${
                page === p
                  ? 'bg-ufo-accent text-ufo-dark shadow-lg shadow-ufo-accent/20'
                  : isDark
                    ? 'hover:bg-ufo-dark-card text-ufo-secondary hover:text-ufo-light'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-ufo-dark'
              }`}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t hidden lg:flex items-center justify-between" style={{ borderColor: isDark ? '#414242' : '#d0d1b8' }}>
          <span className="text-xs text-ufo-secondary">Tema</span>
          <ThemeToggle isDark={isDark} setIsDark={setIsDark} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 pt-14 lg:pt-0 min-h-screen">
        <div className="animate-fade-in" key={page + refreshKey + editingPedidoId + dailyReportDate}>
          {page === 'dashboard' && <DashboardPage isDark={isDark} navigateTo={navigateTo} />}
          {page === 'pedidos' && <PedidosPage isDark={isDark} navigateTo={navigateTo} refresh={refresh} />}
          {page === 'novo-pedido' && <NovoPedidoPage isDark={isDark} navigateTo={navigateTo} refresh={refresh} />}
          {page === 'editar-pedido' && editingPedidoId && (
            <EditarPedidoPage isDark={isDark} navigateTo={navigateTo} refresh={refresh} pedidoId={editingPedidoId} />
          )}
          {page === 'relatorio-diario' && <RelatorioDiarioPage isDark={isDark} navigateTo={navigateTo} initialDate={dailyReportDate} />}
          {page === 'cardapio' && <CardapioPage isDark={isDark} refresh={refresh} />}
          {page === 'clientes' && <ClientesPage isDark={isDark} refresh={refresh} navigateTo={navigateTo} />}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-md"
        style={{
          backgroundColor: isDark ? 'rgba(53,54,54,0.95)' : 'rgba(246,247,227,0.95)',
          borderColor: isDark ? '#414242' : '#d0d1b8'
        }}>
        <div className="flex items-center justify-around py-2">
          {([
            ['dashboard', LayoutDashboard, 'Início'],
            ['pedidos', ShoppingBag, 'Pedidos'],
            ['novo-pedido', PlusCircle, 'Novo'],
            ['relatorio-diario', BarChart3, 'Diário'],
            ['clientes', Users, 'Clientes'],
          ] as [Page, typeof LayoutDashboard, string][]).map(([p, Icon, label]) => (
            <button
              key={p}
              onClick={() => navigateTo(p)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors btn-press ${
                page === p
                  ? 'text-ufo-accent'
                  : 'text-ufo-secondary'
              }`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Theme Toggle ───
function ThemeToggle({ isDark, setIsDark }: { isDark: boolean; setIsDark: (v: boolean) => void }) {
  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className={`relative w-14 h-7 rounded-full transition-colors duration-300 btn-press ${
        isDark ? 'bg-ufo-dark-card' : 'bg-gray-300'
      }`}
    >
      <div className={`absolute top-0.5 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
        isDark
          ? 'left-7 bg-ufo-accent text-ufo-dark'
          : 'left-0.5 bg-white text-yellow-500'
      }`}>
        {isDark ? <Moon size={14} /> : <Sun size={14} />}
      </div>
    </button>
  );
}

// ─── Shared UI Components ───
function Card({ children, isDark, className = '', hover = false, onClick }: { children: React.ReactNode; isDark: boolean; className?: string; hover?: boolean; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`rounded-xl border p-4 sm:p-5 ${hover ? 'card-hover' : ''} ${
      isDark ? 'bg-ufo-dark-card border-ufo-dark-hover' : 'bg-white border-gray-200 shadow-sm'
    } ${className}`}>
      {children}
    </div>
  );
}

function Input({ isDark, label, ...props }: { isDark: boolean; label?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      {label && <label className="block text-sm font-medium mb-1.5 text-ufo-secondary">{label}</label>}
      <input
        {...props}
        className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-colors duration-200 outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
          isDark
            ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50'
            : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
        } ${props.className || ''}`}
      />
    </div>
  );
}

function Select({ isDark, label, children, ...props }: { isDark: boolean; label?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div>
      {label && <label className="block text-sm font-medium mb-1.5 text-ufo-secondary">{label}</label>}
      <select
        {...props}
        className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-colors duration-200 outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
          isDark
            ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light'
            : 'bg-gray-50 border-gray-200 text-ufo-dark'
        } ${props.className || ''}`}
      >
        {children}
      </select>
    </div>
  );
}

function Btn({ children, variant = 'primary', className = '', ...props }: { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base = 'px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 btn-press inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-ufo-accent text-ufo-dark hover:brightness-110 shadow-lg shadow-ufo-accent/20',
    secondary: 'bg-ufo-dark-card text-ufo-light hover:bg-ufo-dark-hover border border-ufo-dark-hover',
    danger: 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20',
    ghost: 'hover:bg-black/5 text-ufo-secondary hover:text-ufo-light',
  };
  return <button className={`${base} ${variants[variant]} ${className}`} {...props}>{children}</button>;
}

function Modal({ isOpen, onClose, title, children, isDark, wide }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; isDark: boolean; wide?: boolean }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        onClick={e => e.stopPropagation()}
        className={`relative w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-2xl border p-5 sm:p-6 animate-scale-in max-h-[90vh] overflow-y-auto ${
          isDark ? 'bg-ufo-dark-card border-ufo-dark-hover' : 'bg-white border-gray-200'
        }`}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/10 transition-colors"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, subtitle }: { icon: typeof Package; title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-ufo-accent/10 flex items-center justify-center mb-4">
        <Icon size={32} className="text-ufo-accent" />
      </div>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-ufo-secondary">{subtitle}</p>
    </div>
  );
}

function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold">{title}</h2>
        {subtitle && <p className="text-sm text-ufo-secondary mt-0.5">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}

function StatusBadge({ status, isDark }: { status: StatusPedido; isDark: boolean }) {
  return (
    <span className={`text-xs px-2.5 py-0.5 rounded-full border font-medium whitespace-nowrap ${isDark ? STATUS_COLORS[status] : STATUS_COLORS_LIGHT[status]}`}>
      {status}
    </span>
  );
}

// ─── DASHBOARD PAGE ───
function DashboardPage({ isDark, navigateTo }: { isDark: boolean; navigateTo: (p: Page, extra?: string) => void }) {
  const metrics = useMemo(() => getDashboardMetrics(), []);
  const [coverImg, setCoverImg] = useState<string | null>(() => getCoverImage());
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setCoverImage(result);
      setCoverImg(result);
      showToast('Capa atualizada!', 'success');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="pb-20 lg:pb-8">
      {/* Hero Header */}
      <div className="relative h-44 sm:h-56 overflow-hidden">
        {coverImg ? (
          <img src={coverImg} className="w-full h-full object-cover" alt="Cover" />
        ) : (
          <div className="w-full h-full bg-ufo-dark" style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(177,250,0,0.08) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(174,179,153,0.06) 0%, transparent 50%)',
          }}>
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23b1fa00' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 lg:p-8">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 sm:gap-3 mb-1">
                <span className="text-2xl sm:text-4xl">🛸</span>
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white truncate">Ufo's Burger</h1>
              </div>
              <p className="text-white/70 text-xs sm:text-sm capitalize">{todayFormatted()}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => fileRef.current?.click()}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm transition-colors btn-press"
                title="Upload capa"
              >
                <Upload size={16} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
              <Btn variant="primary" onClick={() => navigateTo('novo-pedido')} className="text-xs sm:text-sm">
                <PlusCircle size={16} /> <span className="hidden sm:inline">Novo Pedido</span><span className="sm:hidden">Novo</span>
              </Btn>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <MetricCard isDark={isDark} icon={DollarSign} label="Faturamento Hoje" value={formatCurrency(metrics.faturamentoDiario)} accent />
          <MetricCard isDark={isDark} icon={TrendingUp} label="Faturamento Mensal" value={formatCurrency(metrics.faturamentoMensal)} />
          <MetricCard isDark={isDark} icon={ShoppingBag} label="Pedidos Hoje" value={String(metrics.totalPedidosHoje)} />
          <MetricCard isDark={isDark} icon={Star} label="Ticket Médio" value={formatCurrency(metrics.ticketMedio)} />
        </div>

        {/* Chart + Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <Card isDark={isDark} className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-ufo-secondary">Faturamento — Últimos 7 dias</h3>
              <button
                onClick={() => navigateTo('relatorio-diario')}
                className="text-xs text-ufo-accent hover:underline flex items-center gap-1"
              >
                Ver detalhes <ChevronRight size={14} />
              </button>
            </div>
            <MiniBarChart data={metrics.faturamentoPorDia} isDark={isDark} onClickDay={(date) => navigateTo('relatorio-diario', date)} />
          </Card>

          <div className="space-y-4">
            <Card isDark={isDark}>
              <h3 className="text-sm font-semibold text-ufo-secondary mb-3">🏆 Mais Vendido</h3>
              {metrics.produtoMaisVendido ? (
                <div>
                  <p className="text-lg sm:text-xl font-bold">{metrics.produtoMaisVendido.nome}</p>
                  <p className="text-sm text-ufo-secondary">{metrics.produtoMaisVendido.quantidade} unidades</p>
                </div>
              ) : (
                <p className="text-sm text-ufo-secondary">Nenhum pedido ainda</p>
              )}
            </Card>

            <Card isDark={isDark}>
              <h3 className="text-sm font-semibold text-ufo-secondary mb-3">📊 Status dos Pedidos</h3>
              <div className="space-y-2">
                {(['Pendente', 'Em Produção', 'Entregue', 'Cancelado'] as StatusPedido[]).map(s => (
                  <div key={s} className="flex items-center justify-between">
                    <StatusBadge status={s} isDark={isDark} />
                    <span className="text-sm font-bold">{metrics.pedidosPorStatus[s] || 0}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {([
            ['Novo Pedido', PlusCircle, 'novo-pedido'],
            ['Ver Pedidos', ShoppingBag, 'pedidos'],
            ['Relatório Diário', BarChart3, 'relatorio-diario'],
            ['Cardápio', UtensilsCrossed, 'cardapio'],
            ['Clientes', Users, 'clientes'],
          ] as [string, typeof PlusCircle, Page][]).map(([label, Icon, p]) => (
            <button
              key={p}
              onClick={() => navigateTo(p)}
              className={`p-4 rounded-xl border text-left transition-all duration-200 card-hover btn-press ${
                isDark ? 'bg-ufo-dark-card border-ufo-dark-hover hover:border-ufo-accent/30' : 'bg-white border-gray-200 hover:border-ufo-accent/50'
              }`}
            >
              <Icon size={22} className="text-ufo-accent mb-2" />
              <span className="text-xs sm:text-sm font-semibold block">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ isDark, icon: Icon, label, value, accent }: { isDark: boolean; icon: typeof DollarSign; label: string; value: string; accent?: boolean }) {
  return (
    <Card isDark={isDark} hover>
      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center mb-2 sm:mb-3 ${accent ? 'bg-ufo-accent/20' : isDark ? 'bg-ufo-dark/50' : 'bg-gray-100'}`}>
        <Icon size={18} className={accent ? 'text-ufo-accent' : 'text-ufo-secondary'} />
      </div>
      <p className="text-lg sm:text-2xl font-bold truncate">{value}</p>
      <p className="text-[10px] sm:text-xs text-ufo-secondary mt-1">{label}</p>
    </Card>
  );
}

function MiniBarChart({ data, isDark, onClickDay }: { data: { data: string; valor: number }[]; isDark: boolean; onClickDay?: (date: string) => void }) {
  const max = Math.max(...data.map(d => d.valor), 1);
  return (
    <div className="flex items-end gap-1.5 sm:gap-2 h-32 sm:h-40">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 cursor-pointer" onClick={() => onClickDay?.(d.data)}>
          <span className="text-[8px] sm:text-[10px] text-ufo-secondary font-medium">{d.valor > 0 ? formatCurrency(d.valor) : '—'}</span>
          <div className={`w-full rounded-t-lg transition-all duration-500 hover:opacity-80 ${isDark ? 'bg-ufo-accent/80' : 'bg-ufo-accent'}`}
            style={{ height: `${Math.max((d.valor / max) * 100, 4)}%`, minHeight: '4px' }}
          />
          <span className="text-[9px] sm:text-[10px] text-ufo-secondary">{d.data.slice(8)}/{d.data.slice(5, 7)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── RELATÓRIO DIÁRIO PAGE ───
function RelatorioDiarioPage({ isDark, navigateTo, initialDate }: { isDark: boolean; navigateTo: (p: Page, extra?: string) => void; initialDate: string }) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const report = useMemo(() => getDailyReport(selectedDate), [selectedDate]);
  const availableDates = useMemo(() => getAvailableDates(), []);
  const [viewPedido, setViewPedido] = useState<Pedido | null>(null);

  const goDay = (delta: number) => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
      <PageHeader title="Relatório Diário" subtitle="Faturamento e pedidos por dia">
        <Btn variant="ghost" onClick={() => navigateTo('dashboard')}>
          <ArrowLeft size={18} /> Voltar
        </Btn>
      </PageHeader>

      {/* Date Selector */}
      <Card isDark={isDark} className="mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button onClick={() => goDay(-1)} className={`p-2 rounded-xl transition-colors btn-press ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`}>
              <ChevronLeft size={20} />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className={`flex-1 sm:w-44 px-4 py-2.5 rounded-xl border text-sm text-center outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
                isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light' : 'bg-gray-50 border-gray-200 text-ufo-dark'
              }`}
            />
            <button onClick={() => goDay(1)} className={`p-2 rounded-xl transition-colors btn-press ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`}>
              <ChevronRight size={20} />
            </button>
          </div>
          <button
            onClick={() => setSelectedDate(todayISO())}
            className="text-xs text-ufo-accent hover:underline btn-press px-3 py-1.5 rounded-lg"
          >
            Hoje
          </button>
          <p className="text-sm text-ufo-secondary capitalize flex-1 text-center sm:text-right">{formatDateFull(selectedDate)}</p>
        </div>

        {/* Quick date buttons */}
        {availableDates.length > 0 && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
            <p className="text-xs text-ufo-secondary mb-2">Dias com pedidos:</p>
            <div className="flex gap-2 flex-wrap">
              {availableDates.slice(0, 14).map(date => (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-colors btn-press ${
                    date === selectedDate
                      ? 'bg-ufo-accent text-ufo-dark font-bold'
                      : isDark ? 'bg-ufo-dark text-ufo-secondary hover:text-ufo-light' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {formatDate(date)}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {report.totalPedidos === 0 ? (
        <EmptyState icon={BarChart3} title="Sem pedidos neste dia" subtitle={`Nenhum pedido registrado em ${formatDate(selectedDate)}`} />
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card isDark={isDark}>
              <div className="flex items-center gap-2 mb-2">
                <DollarSign size={16} className="text-ufo-accent" />
                <span className="text-xs text-ufo-secondary">Faturamento</span>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-ufo-accent">{formatCurrency(report.faturamento)}</p>
            </Card>
            <Card isDark={isDark}>
              <div className="flex items-center gap-2 mb-2">
                <ShoppingBag size={16} className="text-ufo-secondary" />
                <span className="text-xs text-ufo-secondary">Total Pedidos</span>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{report.totalPedidos}</p>
            </Card>
            <Card isDark={isDark}>
              <div className="flex items-center gap-2 mb-2">
                <Star size={16} className="text-ufo-secondary" />
                <span className="text-xs text-ufo-secondary">Ticket Médio</span>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{formatCurrency(report.ticketMedio)}</p>
            </Card>
            <Card isDark={isDark}>
              <div className="flex items-center gap-2 mb-2">
                <Package size={16} className="text-ufo-secondary" />
                <span className="text-xs text-ufo-secondary">Entregues</span>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-green-400">{report.pedidosEntregues}</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Order List */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-base font-semibold flex items-center gap-2">
                <FileText size={18} className="text-ufo-accent" />
                Pedidos do dia ({report.pedidos.length})
              </h3>
              {report.pedidos.map((p, i) => (
                <div key={p.id} className="animate-slide-up" style={{ animationDelay: `${i * 40}ms` }}>
                  <Card isDark={isDark} hover className="cursor-pointer" onClick={() => setViewPedido(p)}>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-xs font-mono text-ufo-secondary">#{p.id.slice(0, 8)}</span>
                          <StatusBadge status={p.status} isDark={isDark} />
                          <span className="text-xs text-ufo-secondary flex items-center gap-1"><Clock size={10} /> {p.hora}</span>
                        </div>
                        <p className="font-semibold text-sm sm:text-base">{p.cliente_nome}</p>
                        <p className="text-xs text-ufo-secondary mt-0.5">
                          {p.itens.map(it => `${it.quantidade}x ${it.item_nome}`).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <div className="text-right">
                          <p className="text-base sm:text-lg font-bold text-ufo-accent">{formatCurrency(p.total)}</p>
                          <p className="text-[10px] text-ufo-secondary">{p.forma_pagamento}</p>
                        </div>
                        <Eye size={16} className="text-ufo-secondary shrink-0" />
                      </div>
                    </div>
                  </Card>
                </div>
              ))}
            </div>

            {/* Side info */}
            <div className="space-y-4">
              {/* Status breakdown */}
              <Card isDark={isDark}>
                <h4 className="text-sm font-semibold text-ufo-secondary mb-3">Status</h4>
                <div className="space-y-2">
                  {report.pedidosPendentes > 0 && (
                    <div className="flex justify-between items-center">
                      <StatusBadge status="Pendente" isDark={isDark} />
                      <span className="font-bold text-sm">{report.pedidosPendentes}</span>
                    </div>
                  )}
                  {report.pedidosEmProducao > 0 && (
                    <div className="flex justify-between items-center">
                      <StatusBadge status="Em Produção" isDark={isDark} />
                      <span className="font-bold text-sm">{report.pedidosEmProducao}</span>
                    </div>
                  )}
                  {report.pedidosEntregues > 0 && (
                    <div className="flex justify-between items-center">
                      <StatusBadge status="Entregue" isDark={isDark} />
                      <span className="font-bold text-sm">{report.pedidosEntregues}</span>
                    </div>
                  )}
                  {report.pedidosCancelados > 0 && (
                    <div className="flex justify-between items-center">
                      <StatusBadge status="Cancelado" isDark={isDark} />
                      <span className="font-bold text-sm">{report.pedidosCancelados}</span>
                    </div>
                  )}
                </div>
              </Card>

              {/* Payment breakdown */}
              <Card isDark={isDark}>
                <h4 className="text-sm font-semibold text-ufo-secondary mb-3">💳 Formas de Pagamento</h4>
                <div className="space-y-2">
                  {Object.entries(report.formaPagamentoBreakdown).map(([method, data]) => (
                    <div key={method} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {method === 'PIX' ? <Phone size={14} className="text-ufo-accent" /> :
                         method === 'Dinheiro' ? <Banknote size={14} className="text-green-400" /> :
                         <CreditCard size={14} className="text-blue-400" />}
                        <span className="text-sm">{method}</span>
                        <span className="text-xs text-ufo-secondary">({data.count})</span>
                      </div>
                      <span className="text-sm font-bold">{formatCurrency(data.total)}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Top items */}
              <Card isDark={isDark}>
                <h4 className="text-sm font-semibold text-ufo-secondary mb-3">🔥 Itens mais vendidos</h4>
                {report.itensMaisVendidos.length === 0 ? (
                  <p className="text-sm text-ufo-secondary">Nenhum item vendido</p>
                ) : (
                  <div className="space-y-2">
                    {report.itensMaisVendidos.slice(0, 8).map((item, i) => (
                      <div key={item.nome} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            i === 0 ? 'bg-ufo-accent text-ufo-dark' : isDark ? 'bg-ufo-dark text-ufo-secondary' : 'bg-gray-100 text-gray-500'
                          }`}>{i + 1}</span>
                          <span className="text-sm">{item.nome}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-ufo-secondary">{item.quantidade}un</span>
                          <span className="text-sm font-bold ml-2">{formatCurrency(item.receita)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* View Pedido Modal */}
      <Modal isOpen={!!viewPedido} onClose={() => setViewPedido(null)} title={`Pedido #${viewPedido?.id.slice(0, 8) || ''}`} isDark={isDark}>
        {viewPedido && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-ufo-secondary">Cliente:</span> <strong>{viewPedido.cliente_nome}</strong></div>
              <div><span className="text-ufo-secondary">Hora:</span> <strong>{viewPedido.hora}</strong></div>
              <div><span className="text-ufo-secondary">Pagamento:</span> <strong>{viewPedido.forma_pagamento}</strong></div>
              <div><span className="text-ufo-secondary">Status:</span> <StatusBadge status={viewPedido.status} isDark={isDark} /></div>
            </div>
            {viewPedido.observacoes && (
              <p className="text-sm"><span className="text-ufo-secondary">Obs:</span> {viewPedido.observacoes}</p>
            )}
            <div className="border-t pt-3" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
              <h4 className="text-sm font-semibold mb-2">Itens:</h4>
              {viewPedido.itens.map(item => (
                <div key={item.id} className="flex justify-between text-sm py-1.5">
                  <span>{item.quantidade}x {item.item_nome}</span>
                  <span className="font-medium">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-base mt-3 pt-3 border-t" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                <span>Total</span>
                <span className="text-ufo-accent">{formatCurrency(viewPedido.total)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── PEDIDOS PAGE ───
function PedidosPage({ isDark, navigateTo, refresh }: { isDark: boolean; navigateTo: (p: Page, id?: string) => void; refresh: () => void }) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterDate, setFilterDate] = useState('');
  const [viewPedido, setViewPedido] = useState<Pedido | null>(null);

  useEffect(() => { setPedidos(getPedidos()); }, []);

  const filtered = useMemo(() => {
    let list = [...pedidos].sort((a, b) => {
      const da = new Date(a.data + 'T' + a.hora).getTime();
      const db = new Date(b.data + 'T' + b.hora).getTime();
      return db - da;
    });
    if (search) list = list.filter(p => p.cliente_nome.toLowerCase().includes(search.toLowerCase()) || p.id.slice(0, 8).includes(search.toLowerCase()));
    if (filterStatus) list = list.filter(p => p.status === filterStatus);
    if (filterDate) list = list.filter(p => p.data === filterDate);
    return list;
  }, [pedidos, search, filterStatus, filterDate]);

  const handleStatusChange = (id: string, status: StatusPedido) => {
    updatePedidoStatus(id, status);
    setPedidos(getPedidos());
    refresh();
    showToast(`Pedido ${status === 'Cancelado' ? 'cancelado' : 'atualizado'}!`, status === 'Cancelado' ? 'warning' : 'success');
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este pedido?')) {
      deletePedido(id);
      setPedidos(getPedidos());
      refresh();
      showToast('Pedido excluído', 'error');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
      <PageHeader title="Pedidos" subtitle={`${filtered.length} pedido(s)`}>
        <Btn variant="primary" onClick={() => navigateTo('novo-pedido')}>
          <PlusCircle size={16} /> Novo Pedido
        </Btn>
      </PageHeader>

      {/* Filters */}
      <Card isDark={isDark} className="mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ufo-secondary" />
            <input
              placeholder="Buscar cliente ou ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
                isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50' : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
              }`}
            />
          </div>
          <Select isDark={isDark} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">Todos os Status</option>
            <option value="Pendente">Pendente</option>
            <option value="Em Produção">Em Produção</option>
            <option value="Entregue">Entregue</option>
            <option value="Cancelado">Cancelado</option>
          </Select>
          <div className="flex gap-2">
            <Input isDark={isDark} type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="flex-1" />
            {filterDate && (
              <button
                onClick={() => navigateTo('relatorio-diario', filterDate)}
                className="shrink-0 px-3 py-2 rounded-xl text-xs bg-ufo-accent text-ufo-dark font-semibold btn-press"
                title="Ver relatório do dia"
              >
                <BarChart3 size={16} />
              </button>
            )}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="Nenhum pedido encontrado" subtitle="Crie um novo pedido ou ajuste os filtros" />
      ) : (
        <div className="space-y-3">
          {filtered.map((p, i) => (
            <div key={p.id} className="animate-slide-up" style={{ animationDelay: `${i * 30}ms` }}>
              <Card isDark={isDark} hover>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-mono text-ufo-secondary">#{p.id.slice(0, 8)}</span>
                      <StatusBadge status={p.status} isDark={isDark} />
                    </div>
                    <p className="font-semibold text-sm sm:text-base">{p.cliente_nome}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-ufo-secondary flex-wrap">
                      <span className="flex items-center gap-1"><Calendar size={11} /> {formatDate(p.data)}</span>
                      <span className="flex items-center gap-1"><Clock size={11} /> {p.hora}</span>
                      <span>{p.itens.length} item(ns)</span>
                      <span>{p.forma_pagamento}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <p className="text-lg sm:text-xl font-bold text-ufo-accent">{formatCurrency(p.total)}</p>
                    <div className="flex gap-1">
                      <button onClick={() => setViewPedido(p)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`}>
                        <Eye size={16} className="text-ufo-secondary" />
                      </button>
                      {p.status !== 'Cancelado' && p.status !== 'Entregue' && (
                        <button onClick={() => navigateTo('editar-pedido', p.id)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`}>
                          <Edit3 size={16} className="text-ufo-secondary" />
                        </button>
                      )}
                      <button onClick={() => handleDelete(p.id)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}>
                        <Trash2 size={16} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Status change buttons */}
                {p.status !== 'Cancelado' && p.status !== 'Entregue' && (
                  <div className="flex gap-2 mt-3 pt-3 border-t flex-wrap" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                    {p.status === 'Pendente' && (
                      <button onClick={() => handleStatusChange(p.id, 'Em Produção')} className="text-xs px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors btn-press">
                        Iniciar Produção
                      </button>
                    )}
                    {p.status === 'Em Produção' && (
                      <button onClick={() => handleStatusChange(p.id, 'Entregue')} className="text-xs px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors btn-press">
                        Marcar Entregue
                      </button>
                    )}
                    <button onClick={() => handleStatusChange(p.id, 'Cancelado')} className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors btn-press">
                      Cancelar
                    </button>
                  </div>
                )}
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* View Modal */}
      <Modal isOpen={!!viewPedido} onClose={() => setViewPedido(null)} title={`Pedido #${viewPedido?.id.slice(0, 8) || ''}`} isDark={isDark}>
        {viewPedido && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-ufo-secondary">Cliente:</span> <strong>{viewPedido.cliente_nome}</strong></div>
              <div><span className="text-ufo-secondary">Data:</span> <strong>{formatDate(viewPedido.data)} {viewPedido.hora}</strong></div>
              <div><span className="text-ufo-secondary">Pagamento:</span> <strong>{viewPedido.forma_pagamento}</strong></div>
              <div><span className="text-ufo-secondary">Status:</span> <StatusBadge status={viewPedido.status} isDark={isDark} /></div>
            </div>
            {viewPedido.observacoes && (
              <p className="text-sm"><span className="text-ufo-secondary">Obs:</span> {viewPedido.observacoes}</p>
            )}
            <div className="border-t pt-3" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
              <h4 className="text-sm font-semibold mb-2">Itens:</h4>
              {viewPedido.itens.map(item => (
                <div key={item.id} className="flex justify-between text-sm py-1.5">
                  <span>{item.quantidade}x {item.item_nome}</span>
                  <span className="font-medium">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-base mt-3 pt-3 border-t" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                <span>Total</span>
                <span className="text-ufo-accent">{formatCurrency(viewPedido.total)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── NOVO PEDIDO PAGE ───
interface CartItem {
  item_id: string;
  item_nome: string;
  quantidade: number;
  preco_unitario: number;
}

function NovoPedidoPage({ isDark, navigateTo, refresh }: { isDark: boolean; navigateTo: (p: Page) => void; refresh: () => void }) {
  const [menuItems] = useState<MenuItem[]>(() => getMenuItems().filter(m => m.ativo));
  const [clientes, setClientes] = useState<Cliente[]>(() => getClientes());
  const [clienteSearch, setClienteSearch] = useState('');
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [showNewCliente, setShowNewCliente] = useState(false);
  const [newNome, setNewNome] = useState('');
  const [newBloco, setNewBloco] = useState('');
  const [newTelefone, setNewTelefone] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pagamento, setPagamento] = useState<FormaPagamento>('PIX');
  const [obs, setObs] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [showCartMobile, setShowCartMobile] = useState(false);

  const categories = useMemo(() => [...new Set(menuItems.map(m => m.categoria))], [menuItems]);
  const filteredMenu = useMemo(() => {
    let list = menuItems;
    if (selectedCat) list = list.filter(m => m.categoria === selectedCat);
    if (menuSearch) list = list.filter(m => m.nome.toLowerCase().includes(menuSearch.toLowerCase()));
    return list;
  }, [menuItems, selectedCat, menuSearch]);

  const filteredClientes = useMemo(() => {
    if (!clienteSearch) return clientes.slice(0, 15);
    return clientes.filter(c => c.nome.toLowerCase().includes(clienteSearch.toLowerCase()));
  }, [clientes, clienteSearch]);

  const total = useMemo(() => cart.reduce((s, c) => s + c.quantidade * c.preco_unitario, 0), [cart]);
  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.quantidade, 0), [cart]);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.item_id === item.id);
      if (existing) {
        return prev.map(c => c.item_id === item.id ? { ...c, quantidade: c.quantidade + 1 } : c);
      }
      return [...prev, { item_id: item.id, item_nome: item.nome, quantidade: 1, preco_unitario: item.preco }];
    });
    showToast(`${item.nome} adicionado`, 'info');
  };

  const updateQty = (itemId: string, delta: number) => {
    setCart(prev => {
      return prev.map(c => {
        if (c.item_id === itemId) {
          const nq = c.quantidade + delta;
          return nq <= 0 ? null : { ...c, quantidade: nq };
        }
        return c;
      }).filter(Boolean) as CartItem[];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(c => c.item_id !== itemId));
  };

  const handleCreateCliente = () => {
    if (!newNome.trim()) { showToast('Nome do cliente é obrigatório', 'error'); return; }
    const existing = findClienteByNome(newNome.trim());
    if (existing) { showToast('Cliente já cadastrado!', 'warning'); setSelectedCliente(existing); setShowNewCliente(false); return; }
    const c = addCliente({ nome: newNome.trim(), bloco: newBloco.trim(), telefone: newTelefone.trim() });
    setSelectedCliente(c);
    setClientes(getClientes());
    setShowNewCliente(false);
    setNewNome(''); setNewBloco(''); setNewTelefone('');
    showToast('Cliente cadastrado!', 'success');
  };

  const handleSubmit = () => {
    if (!selectedCliente) { showToast('Selecione ou cadastre um cliente', 'error'); return; }
    if (cart.length === 0) { showToast('Adicione pelo menos um item', 'error'); return; }
    if (total === 0) { showToast('Total não pode ser zero', 'error'); return; }

    addPedido({
      cliente_id: selectedCliente.id,
      cliente_nome: selectedCliente.nome,
      forma_pagamento: pagamento,
      observacoes: obs,
      itens: cart,
    });

    showToast('Pedido criado com sucesso! 🎉', 'success');
    refresh();
    navigateTo('pedidos');
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
      <PageHeader title="Novo Pedido" subtitle="Selecione o cliente e adicione os itens">
        <Btn variant="ghost" onClick={() => navigateTo('pedidos')}>
          <ArrowLeft size={18} /> Voltar
        </Btn>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Left - Client & Menu */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          {/* Client Selection */}
          <Card isDark={isDark}>
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2"><Users size={18} className="text-ufo-accent" /> Cliente</h3>
            {selectedCliente ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{selectedCliente.nome}</p>
                  <p className="text-xs text-ufo-secondary">
                    {selectedCliente.bloco && `${selectedCliente.bloco} • `}{selectedCliente.telefone || 'Sem telefone'}
                  </p>
                </div>
                <button onClick={() => setSelectedCliente(null)} className="text-xs text-red-400 hover:text-red-300 transition-colors btn-press px-2 py-1">Alterar</button>
              </div>
            ) : (
              <div className="space-y-3">
                <Input isDark={isDark} placeholder="Buscar cliente..." value={clienteSearch} onChange={e => setClienteSearch(e.target.value)} />
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {filteredClientes.map(c => (
                    <button
                      key={c.id}
                      onClick={() => { setSelectedCliente(c); setClienteSearch(''); }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`}
                    >
                      <span className="font-medium">{c.nome}</span>
                      {c.bloco && <span className="text-ufo-secondary ml-2 text-xs">• {c.bloco}</span>}
                      {c.telefone && <span className="text-ufo-secondary ml-2 text-xs">• {c.telefone}</span>}
                    </button>
                  ))}
                  {filteredClientes.length === 0 && clienteSearch && (
                    <p className="text-sm text-ufo-secondary text-center py-3">Nenhum cliente encontrado</p>
                  )}
                </div>
                <button
                  onClick={() => setShowNewCliente(true)}
                  className="w-full text-sm text-ufo-accent hover:underline flex items-center gap-1 justify-center py-2 btn-press"
                >
                  <PlusCircle size={16} /> Cadastrar novo cliente
                </button>
              </div>
            )}
          </Card>

          {/* Menu Items */}
          <Card isDark={isDark}>
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2"><UtensilsCrossed size={18} className="text-ufo-accent" /> Cardápio</h3>
            <div className="space-y-3 mb-4">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ufo-secondary" />
                <input
                  placeholder="Buscar item..."
                  value={menuSearch}
                  onChange={e => setMenuSearch(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
                    isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50' : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
                  }`}
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setSelectedCat('')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors btn-press ${
                    selectedCat === '' ? 'bg-ufo-accent text-ufo-dark' : isDark ? 'bg-ufo-dark text-ufo-secondary' : 'bg-gray-100 text-gray-600'
                  }`}
                >Todos</button>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCat(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors btn-press ${
                      selectedCat === cat ? 'bg-ufo-accent text-ufo-dark' : isDark ? 'bg-ufo-dark text-ufo-secondary' : 'bg-gray-100 text-gray-600'
                    }`}
                  >{cat}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredMenu.map(item => {
                const inCart = cart.find(c => c.item_id === item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all duration-200 btn-press ${
                      inCart
                        ? 'border-ufo-accent/50 bg-ufo-accent/5'
                        : isDark
                          ? 'border-ufo-dark-hover hover:border-ufo-accent/30 hover:bg-ufo-dark'
                          : 'border-gray-200 hover:border-ufo-accent/30 hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium">{item.nome}</p>
                      <p className="text-xs text-ufo-secondary">{item.categoria}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-ufo-accent">{formatCurrency(item.preco)}</p>
                      {inCart && (
                        <span className="text-xs text-ufo-accent font-bold">×{inCart.quantidade}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right - Cart (Desktop) */}
        <div className="hidden lg:block">
          <div className="sticky top-4">
            <CartPanel
              isDark={isDark}
              cart={cart}
              total={total}
              pagamento={pagamento}
              obs={obs}
              selectedCliente={selectedCliente}
              setPagamento={setPagamento}
              setObs={setObs}
              updateQty={updateQty}
              removeFromCart={removeFromCart}
              handleSubmit={handleSubmit}
            />
          </div>
        </div>
      </div>

      {/* Mobile Cart FAB */}
      <div className="lg:hidden fixed bottom-16 right-4 z-40">
        <button
          onClick={() => setShowCartMobile(true)}
          className="w-14 h-14 rounded-full bg-ufo-accent text-ufo-dark flex items-center justify-center shadow-lg shadow-ufo-accent/30 btn-press relative"
        >
          <ShoppingBag size={22} />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
              {cartCount}
            </span>
          )}
        </button>
        {total > 0 && (
          <p className="text-center text-xs font-bold text-ufo-accent mt-1">{formatCurrency(total)}</p>
        )}
      </div>

      {/* Mobile Cart Modal */}
      <Modal isOpen={showCartMobile} onClose={() => setShowCartMobile(false)} title="Resumo do Pedido" isDark={isDark} wide>
        <CartPanel
          isDark={isDark}
          cart={cart}
          total={total}
          pagamento={pagamento}
          obs={obs}
          selectedCliente={selectedCliente}
          setPagamento={setPagamento}
          setObs={setObs}
          updateQty={updateQty}
          removeFromCart={removeFromCart}
          handleSubmit={() => { setShowCartMobile(false); handleSubmit(); }}
        />
      </Modal>

      {/* New Client Modal */}
      <Modal isOpen={showNewCliente} onClose={() => setShowNewCliente(false)} title="Novo Cliente" isDark={isDark}>
        <div className="space-y-4">
          <Input isDark={isDark} label="Nome *" value={newNome} onChange={e => setNewNome(e.target.value)} placeholder="Nome completo" />
          <Input isDark={isDark} label="Bloco / Endereço" value={newBloco} onChange={e => setNewBloco(e.target.value)} placeholder="Ex: Bloco A, Apt 101" />
          <Input isDark={isDark} label="Telefone" value={newTelefone} onChange={e => setNewTelefone(e.target.value)} placeholder="(00) 00000-0000" />
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" className="flex-1 justify-center" onClick={() => setShowNewCliente(false)}>Cancelar</Btn>
            <Btn variant="primary" className="flex-1 justify-center" onClick={handleCreateCliente}>Cadastrar</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Cart Panel (shared desktop + mobile) ───
function CartPanel({ isDark, cart, total, pagamento, obs, selectedCliente, setPagamento, setObs, updateQty, removeFromCart, handleSubmit }: {
  isDark: boolean;
  cart: CartItem[];
  total: number;
  pagamento: FormaPagamento;
  obs: string;
  selectedCliente: Cliente | null;
  setPagamento: (v: FormaPagamento) => void;
  setObs: (v: string) => void;
  updateQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  handleSubmit: () => void;
}) {
  return (
    <Card isDark={isDark}>
      <h3 className="text-base font-semibold mb-4 flex items-center gap-2 lg:flex hidden">
        <ShoppingBag size={18} className="text-ufo-accent" /> Resumo do Pedido
      </h3>

      {cart.length === 0 ? (
        <p className="text-sm text-ufo-secondary text-center py-8">Nenhum item adicionado</p>
      ) : (
        <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
          {cart.map(item => (
            <div key={item.item_id} className={`flex items-center gap-2 p-3 rounded-xl ${isDark ? 'bg-ufo-dark' : 'bg-gray-50'}`}>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.item_nome}</p>
                <p className="text-xs text-ufo-secondary">{formatCurrency(item.preco_unitario)} un.</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => updateQty(item.item_id, -1)} className="w-7 h-7 rounded-lg bg-ufo-accent/10 text-ufo-accent flex items-center justify-center btn-press">
                  <Minus size={14} />
                </button>
                <span className="text-sm font-bold w-6 text-center">{item.quantidade}</span>
                <button onClick={() => updateQty(item.item_id, 1)} className="w-7 h-7 rounded-lg bg-ufo-accent/10 text-ufo-accent flex items-center justify-center btn-press">
                  <Plus size={14} />
                </button>
              </div>
              <p className="text-sm font-bold min-w-[60px] text-right">{formatCurrency(item.quantidade * item.preco_unitario)}</p>
              <button onClick={() => removeFromCart(item.item_id)} className="text-red-400 hover:text-red-300 btn-press p-1">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="border-t pt-4 space-y-4" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold">Total</span>
          <span className="text-2xl font-bold text-ufo-accent">{formatCurrency(total)}</span>
        </div>

        <Select isDark={isDark} label="Forma de Pagamento" value={pagamento} onChange={e => setPagamento(e.target.value as FormaPagamento)}>
          <option value="PIX">PIX</option>
          <option value="Dinheiro">Dinheiro</option>
          <option value="Cartão Débito">Cartão Débito</option>
          <option value="Cartão Crédito">Cartão Crédito</option>
        </Select>

        <div>
          <label className="block text-sm font-medium mb-1.5 text-ufo-secondary">Observações</label>
          <textarea
            value={obs}
            onChange={e => setObs(e.target.value)}
            rows={2}
            className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 resize-none ${
              isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50' : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
            }`}
            placeholder="Ex: sem cebola, extra bacon..."
          />
        </div>

        <Btn variant="primary" className="w-full justify-center text-base py-3" onClick={handleSubmit} disabled={!selectedCliente || cart.length === 0}>
          Confirmar Pedido
        </Btn>
      </div>
    </Card>
  );
}

// ─── EDITAR PEDIDO PAGE ───
function EditarPedidoPage({ isDark, navigateTo, refresh, pedidoId }: { isDark: boolean; navigateTo: (p: Page) => void; refresh: () => void; pedidoId: string }) {
  const pedido = useMemo(() => getPedidoById(pedidoId), [pedidoId]);
  const [menuItems] = useState<MenuItem[]>(() => getMenuItems().filter(m => m.ativo));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pagamento, setPagamento] = useState<FormaPagamento>('PIX');
  const [obs, setObs] = useState('');
  const [status, setStatus] = useState<StatusPedido>('Pendente');
  const [menuSearch, setMenuSearch] = useState('');
  const [showCartMobile, setShowCartMobile] = useState(false);

  useEffect(() => {
    if (pedido) {
      setCart(pedido.itens.map(i => ({ item_id: i.item_id, item_nome: i.item_nome, quantidade: i.quantidade, preco_unitario: i.preco_unitario })));
      setPagamento(pedido.forma_pagamento);
      setObs(pedido.observacoes);
      setStatus(pedido.status);
    }
  }, [pedido]);

  if (!pedido) return <div className="p-8 text-center">Pedido não encontrado</div>;

  const total = cart.reduce((s, c) => s + c.quantidade * c.preco_unitario, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantidade, 0);

  const filteredMenu = menuSearch
    ? menuItems.filter(m => m.nome.toLowerCase().includes(menuSearch.toLowerCase()))
    : menuItems;

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.item_id === item.id);
      if (existing) return prev.map(c => c.item_id === item.id ? { ...c, quantidade: c.quantidade + 1 } : c);
      return [...prev, { item_id: item.id, item_nome: item.nome, quantidade: 1, preco_unitario: item.preco }];
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setCart(prev => prev.map(c => {
      if (c.item_id === itemId) {
        const nq = c.quantidade + delta;
        return nq <= 0 ? null : { ...c, quantidade: nq };
      }
      return c;
    }).filter(Boolean) as CartItem[]);
  };

  const handleSave = () => {
    if (cart.length === 0) { showToast('Adicione pelo menos um item', 'error'); return; }
    updatePedido(pedidoId, {
      forma_pagamento: pagamento,
      observacoes: obs,
      status,
      itens: cart,
    });
    showToast('Pedido atualizado! ✅', 'success');
    refresh();
    navigateTo('pedidos');
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
      <PageHeader title={`Editar #${pedidoId.slice(0, 8)}`} subtitle={`Cliente: ${pedido.cliente_nome}`}>
        <Btn variant="ghost" onClick={() => navigateTo('pedidos')}>
          <ArrowLeft size={18} /> Voltar
        </Btn>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <Card isDark={isDark}>
            <h3 className="text-base font-semibold mb-4">Adicionar Itens</h3>
            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ufo-secondary" />
              <input
                placeholder="Buscar item..."
                value={menuSearch}
                onChange={e => setMenuSearch(e.target.value)}
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
                  isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50' : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
                }`}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-96 overflow-y-auto">
              {filteredMenu.map(item => {
                const inCart = cart.find(c => c.item_id === item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all btn-press ${
                      inCart ? 'border-ufo-accent/50 bg-ufo-accent/5' :
                      isDark ? 'border-ufo-dark-hover hover:border-ufo-accent/30 hover:bg-ufo-dark' : 'border-gray-200 hover:border-ufo-accent/30 hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-medium">{item.nome}</span>
                      {inCart && <span className="text-xs text-ufo-accent ml-2 font-bold">×{inCart.quantidade}</span>}
                    </div>
                    <span className="text-sm font-bold text-ufo-accent">{formatCurrency(item.preco)}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Desktop Cart */}
        <div className="hidden lg:block">
          <div className="sticky top-4">
            <Card isDark={isDark}>
              <h3 className="text-base font-semibold mb-4">Itens do Pedido</h3>
              <div className="space-y-2 mb-4 max-h-52 overflow-y-auto">
                {cart.map(item => (
                  <div key={item.item_id} className={`flex items-center gap-2 p-2 rounded-lg ${isDark ? 'bg-ufo-dark' : 'bg-gray-50'}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{item.item_nome}</p>
                      <p className="text-xs text-ufo-secondary">{formatCurrency(item.preco_unitario)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.item_id, -1)} className="w-6 h-6 rounded bg-ufo-accent/10 text-ufo-accent flex items-center justify-center btn-press"><Minus size={12} /></button>
                      <span className="text-sm font-bold w-5 text-center">{item.quantidade}</span>
                      <button onClick={() => updateQty(item.item_id, 1)} className="w-6 h-6 rounded bg-ufo-accent/10 text-ufo-accent flex items-center justify-center btn-press"><Plus size={12} /></button>
                    </div>
                    <span className="text-sm font-bold min-w-[55px] text-right">{formatCurrency(item.quantidade * item.preco_unitario)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 space-y-3" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold">Total</span>
                  <span className="text-xl font-bold text-ufo-accent">{formatCurrency(total)}</span>
                </div>
                <Select isDark={isDark} label="Status" value={status} onChange={e => setStatus(e.target.value as StatusPedido)}>
                  <option value="Pendente">Pendente</option>
                  <option value="Em Produção">Em Produção</option>
                  <option value="Entregue">Entregue</option>
                  <option value="Cancelado">Cancelado</option>
                </Select>
                <Select isDark={isDark} label="Pagamento" value={pagamento} onChange={e => setPagamento(e.target.value as FormaPagamento)}>
                  <option value="PIX">PIX</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Cartão Débito">Cartão Débito</option>
                  <option value="Cartão Crédito">Cartão Crédito</option>
                </Select>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-ufo-secondary">Observações</label>
                  <textarea
                    value={obs}
                    onChange={e => setObs(e.target.value)}
                    rows={2}
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 resize-none ${
                      isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light' : 'bg-gray-50 border-gray-200 text-ufo-dark'
                    }`}
                  />
                </div>
                <Btn variant="primary" className="w-full justify-center py-3" onClick={handleSave}>
                  Salvar Alterações
                </Btn>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Mobile Cart FAB */}
      <div className="lg:hidden fixed bottom-16 right-4 z-40">
        <button
          onClick={() => setShowCartMobile(true)}
          className="w-14 h-14 rounded-full bg-ufo-accent text-ufo-dark flex items-center justify-center shadow-lg shadow-ufo-accent/30 btn-press relative"
        >
          <ShoppingBag size={22} />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Cart Modal */}
      <Modal isOpen={showCartMobile} onClose={() => setShowCartMobile(false)} title="Editar Pedido" isDark={isDark} wide>
        <div className="space-y-3">
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {cart.map(item => (
              <div key={item.item_id} className={`flex items-center gap-2 p-3 rounded-xl ${isDark ? 'bg-ufo-dark' : 'bg-gray-50'}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.item_nome}</p>
                  <p className="text-xs text-ufo-secondary">{formatCurrency(item.preco_unitario)}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => updateQty(item.item_id, -1)} className="w-7 h-7 rounded-lg bg-ufo-accent/10 text-ufo-accent flex items-center justify-center btn-press"><Minus size={14} /></button>
                  <span className="text-sm font-bold w-6 text-center">{item.quantidade}</span>
                  <button onClick={() => updateQty(item.item_id, 1)} className="w-7 h-7 rounded-lg bg-ufo-accent/10 text-ufo-accent flex items-center justify-center btn-press"><Plus size={14} /></button>
                </div>
                <p className="text-sm font-bold min-w-[55px] text-right">{formatCurrency(item.quantidade * item.preco_unitario)}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center border-t pt-3" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
            <span className="font-bold">Total</span>
            <span className="text-xl font-bold text-ufo-accent">{formatCurrency(total)}</span>
          </div>
          <Select isDark={isDark} label="Status" value={status} onChange={e => setStatus(e.target.value as StatusPedido)}>
            <option value="Pendente">Pendente</option>
            <option value="Em Produção">Em Produção</option>
            <option value="Entregue">Entregue</option>
            <option value="Cancelado">Cancelado</option>
          </Select>
          <Select isDark={isDark} label="Pagamento" value={pagamento} onChange={e => setPagamento(e.target.value as FormaPagamento)}>
            <option value="PIX">PIX</option>
            <option value="Dinheiro">Dinheiro</option>
            <option value="Cartão Débito">Cartão Débito</option>
            <option value="Cartão Crédito">Cartão Crédito</option>
          </Select>
          <div>
            <label className="block text-sm font-medium mb-1.5 text-ufo-secondary">Observações</label>
            <textarea
              value={obs}
              onChange={e => setObs(e.target.value)}
              rows={2}
              className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 resize-none ${
                isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light' : 'bg-gray-50 border-gray-200 text-ufo-dark'
              }`}
            />
          </div>
          <Btn variant="primary" className="w-full justify-center py-3" onClick={() => { setShowCartMobile(false); handleSave(); }}>
            Salvar Alterações
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

// ─── CARDÁPIO PAGE ───
function CardapioPage({ isDark, refresh }: { isDark: boolean; refresh: () => void }) {
  const [items, setItems] = useState<MenuItem[]>(() => getMenuItems());
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('');
  const [preco, setPreco] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [search, setSearch] = useState('');

  const reloadItems = () => setItems(getMenuItems());

  const categories = useMemo(() => [...new Set(items.map(m => m.categoria))], [items]);

  const filtered = useMemo(() => {
    if (!search) return items;
    return items.filter(m => m.nome.toLowerCase().includes(search.toLowerCase()));
  }, [items, search]);

  const groupedByCategory = useMemo(() => {
    const groups: Record<string, MenuItem[]> = {};
    filtered.forEach(item => {
      if (!groups[item.categoria]) groups[item.categoria] = [];
      groups[item.categoria].push(item);
    });
    return groups;
  }, [filtered]);

  const openNew = () => {
    setEditingItem(null);
    setNome(''); setCategoria(''); setPreco(''); setAtivo(true);
    setShowModal(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditingItem(item);
    setNome(item.nome);
    setCategoria(item.categoria);
    setPreco(String(item.preco));
    setAtivo(item.ativo);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!nome.trim()) { showToast('Nome é obrigatório', 'error'); return; }
    if (!categoria.trim()) { showToast('Categoria é obrigatória', 'error'); return; }
    if (!preco || isNaN(Number(preco)) || Number(preco) <= 0) { showToast('Preço inválido', 'error'); return; }

    if (editingItem) {
      updateMenuItem(editingItem.id, { nome: nome.trim(), categoria: categoria.trim(), preco: Number(preco), ativo });
      showToast('Item atualizado!', 'success');
    } else {
      addMenuItem({ nome: nome.trim(), categoria: categoria.trim(), preco: Number(preco), ativo });
      showToast('Item adicionado!', 'success');
    }
    reloadItems();
    setShowModal(false);
    refresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('Excluir este item do cardápio?')) {
      deleteMenuItem(id);
      reloadItems();
      refresh();
      showToast('Item removido', 'error');
    }
  };

  const toggleActive = (item: MenuItem) => {
    updateMenuItem(item.id, { ativo: !item.ativo });
    reloadItems();
    showToast(item.ativo ? 'Item desativado' : 'Item ativado', 'info');
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
      <PageHeader title="Cardápio" subtitle={`${items.length} itens cadastrados`}>
        <Btn variant="primary" onClick={openNew}>
          <PlusCircle size={16} /> Novo Item
        </Btn>
      </PageHeader>

      <Card isDark={isDark} className="mb-6">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ufo-secondary" />
          <input
            placeholder="Buscar item..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
              isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50' : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
            }`}
          />
        </div>
      </Card>

      {Object.keys(groupedByCategory).length === 0 ? (
        <EmptyState icon={UtensilsCrossed} title="Cardápio vazio" subtitle="Adicione seu primeiro item" />
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedByCategory).map(([cat, catItems]) => (
            <div key={cat}>
              <h3 className="text-base sm:text-lg font-bold mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-ufo-accent" />
                {cat}
                <span className="text-xs text-ufo-secondary font-normal">({catItems.length})</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {catItems.map((item, i) => (
                  <div key={item.id} className="animate-slide-up" style={{ animationDelay: `${i * 30}ms` }}>
                    <Card isDark={isDark} hover className={`${!item.ativo ? 'opacity-50' : ''}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-sm sm:text-base">{item.nome}</p>
                          <p className="text-xs text-ufo-secondary">{item.categoria}</p>
                        </div>
                        <p className="text-lg font-bold text-ufo-accent">{formatCurrency(item.preco)}</p>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                        <button
                          onClick={() => toggleActive(item)}
                          className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors btn-press ${
                            item.ativo
                              ? 'bg-green-500/10 text-green-400 border-green-500/20'
                              : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}
                        >
                          {item.ativo ? 'Ativo' : 'Inativo'}
                        </button>
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(item)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`}>
                            <Edit3 size={14} className="text-ufo-secondary" />
                          </button>
                          <button onClick={() => handleDelete(item.id)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}>
                            <Trash2 size={14} className="text-red-400" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingItem ? 'Editar Item' : 'Novo Item'} isDark={isDark}>
        <div className="space-y-4">
          <Input isDark={isDark} label="Nome *" value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: X-Bacon" />
          <Input isDark={isDark} label="Categoria *" value={categoria} onChange={e => setCategoria(e.target.value)} placeholder="Ex: Hambúrgueres" list="cat-list" />
          <datalist id="cat-list">
            {categories.map(c => <option key={c} value={c} />)}
          </datalist>
          <Input isDark={isDark} label="Preço *" type="number" step="0.01" min="0" value={preco} onChange={e => setPreco(e.target.value)} placeholder="0.00" />
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-ufo-secondary">Ativo:</label>
            <button
              onClick={() => setAtivo(!ativo)}
              className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${ativo ? 'bg-ufo-accent' : isDark ? 'bg-ufo-dark-hover' : 'bg-gray-300'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all duration-300 ${ativo ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" className="flex-1 justify-center" onClick={() => setShowModal(false)}>Cancelar</Btn>
            <Btn variant="primary" className="flex-1 justify-center" onClick={handleSave}>
              {editingItem ? 'Atualizar' : 'Adicionar'}
            </Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── CLIENTES PAGE ───
function ClientesPage({ isDark, refresh, navigateTo }: { isDark: boolean; refresh: () => void; navigateTo: (p: Page, extra?: string) => void }) {
  const [clientes, setClientes] = useState<Cliente[]>(() => getClientes());
  const [showModal, setShowModal] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [nome, setNome] = useState('');
  const [bloco, setBloco] = useState('');
  const [telefone, setTelefone] = useState('');
  const [search, setSearch] = useState('');
  const [viewCliente, setViewCliente] = useState<Cliente | null>(null);

  // Reload clientes from storage to get the latest data
  const reloadClientes = useCallback(() => {
    setClientes(getClientes());
  }, []);

  // Refresh on mount and when refresh key changes
  useEffect(() => { reloadClientes(); }, [reloadClientes]);

  const filtered = useMemo(() => {
    if (!search) return clientes;
    return clientes.filter(c =>
      c.nome.toLowerCase().includes(search.toLowerCase()) ||
      c.bloco.toLowerCase().includes(search.toLowerCase()) ||
      c.telefone.includes(search)
    );
  }, [clientes, search]);

  const openNew = () => {
    setEditingCliente(null);
    setNome(''); setBloco(''); setTelefone('');
    setShowModal(true);
  };

  const openEdit = (c: Cliente) => {
    setEditingCliente(c);
    setNome(c.nome); setBloco(c.bloco); setTelefone(c.telefone);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!nome.trim()) { showToast('Nome é obrigatório', 'error'); return; }
    if (editingCliente) {
      updateCliente(editingCliente.id, { nome: nome.trim(), bloco: bloco.trim(), telefone: telefone.trim() });
      showToast('Cliente atualizado!', 'success');
    } else {
      const existing = findClienteByNome(nome.trim());
      if (existing) { showToast('Cliente já cadastrado!', 'warning'); return; }
      addCliente({ nome: nome.trim(), bloco: bloco.trim(), telefone: telefone.trim() });
      showToast('Cliente cadastrado!', 'success');
    }
    reloadClientes();
    setShowModal(false);
    refresh();
  };

  const handleDelete = (id: string) => {
    const pedidos = getPedidos().filter(p => p.cliente_id === id);
    if (pedidos.length > 0) {
      showToast('Não é possível excluir: cliente possui pedidos', 'error');
      return;
    }
    if (confirm('Excluir este cliente?')) {
      deleteCliente(id);
      reloadClientes();
      refresh();
      showToast('Cliente removido', 'error');
    }
  };

  const getClientePedidos = (clienteId: string) => {
    return getPedidos().filter(p => p.cliente_id === clienteId).sort((a, b) =>
      new Date(b.data + 'T' + b.hora).getTime() - new Date(a.data + 'T' + a.hora).getTime()
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
      <PageHeader title="Clientes" subtitle={`${clientes.length} cliente(s) cadastrado(s)`}>
        <Btn variant="primary" onClick={openNew}>
          <PlusCircle size={16} /> Novo Cliente
        </Btn>
      </PageHeader>

      <Card isDark={isDark} className="mb-6">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ufo-secondary" />
          <input
            placeholder="Buscar por nome, bloco ou telefone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-ufo-accent/50 ${
              isDark ? 'bg-ufo-dark border-ufo-dark-hover text-ufo-light placeholder:text-ufo-secondary/50' : 'bg-gray-50 border-gray-200 text-ufo-dark placeholder:text-gray-400'
            }`}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="Nenhum cliente encontrado" subtitle="Cadastre seu primeiro cliente" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filtered.map((c, i) => (
            <div key={c.id} className="animate-slide-up" style={{ animationDelay: `${i * 30}ms` }}>
              <Card isDark={isDark} hover>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-ufo-accent/20 flex items-center justify-center text-ufo-accent font-bold text-sm shrink-0">
                    {c.nome.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setViewCliente(c)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`} title="Ver histórico">
                      <Eye size={14} className="text-ufo-secondary" />
                    </button>
                    <button onClick={() => openEdit(c)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-ufo-dark' : 'hover:bg-gray-100'}`} title="Editar">
                      <Edit3 size={14} className="text-ufo-secondary" />
                    </button>
                    <button onClick={() => handleDelete(c.id)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`} title="Excluir">
                      <Trash2 size={14} className="text-red-400" />
                    </button>
                  </div>
                </div>
                <p className="font-semibold text-sm sm:text-base">{c.nome}</p>
                <div className="flex flex-col gap-1 mt-2 text-xs text-ufo-secondary">
                  {c.bloco && <span className="flex items-center gap-1"><MapPin size={12} /> {c.bloco}</span>}
                  {c.telefone && <span className="flex items-center gap-1"><Phone size={12} /> {c.telefone}</span>}
                  <span className="flex items-center gap-1"><Calendar size={12} /> Desde {formatDate(c.data_cadastro.split('T')[0])}</span>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                  <span className="text-xs text-ufo-secondary">Total gasto</span>
                  <span className="font-bold text-ufo-accent text-sm">{formatCurrency(c.total_gasto)}</span>
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingCliente ? 'Editar Cliente' : 'Novo Cliente'} isDark={isDark}>
        <div className="space-y-4">
          <Input isDark={isDark} label="Nome *" value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome completo" />
          <Input isDark={isDark} label="Bloco / Endereço" value={bloco} onChange={e => setBloco(e.target.value)} placeholder="Ex: Bloco A, Apt 101" />
          <Input isDark={isDark} label="Telefone" value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="(00) 00000-0000" />
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" className="flex-1 justify-center" onClick={() => setShowModal(false)}>Cancelar</Btn>
            <Btn variant="primary" className="flex-1 justify-center" onClick={handleSave}>
              {editingCliente ? 'Atualizar' : 'Cadastrar'}
            </Btn>
          </div>
        </div>
      </Modal>

      {/* View Client History Modal */}
      <Modal isOpen={!!viewCliente} onClose={() => setViewCliente(null)} title={`${viewCliente?.nome || ''}`} isDark={isDark} wide>
        {viewCliente && (() => {
          const pedidos = getClientePedidos(viewCliente.id);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-ufo-secondary">Bloco:</span> <strong>{viewCliente.bloco || '—'}</strong></div>
                <div><span className="text-ufo-secondary">Telefone:</span> <strong>{viewCliente.telefone || '—'}</strong></div>
                <div><span className="text-ufo-secondary">Total gasto:</span> <strong className="text-ufo-accent">{formatCurrency(viewCliente.total_gasto)}</strong></div>
                <div><span className="text-ufo-secondary">Último pedido:</span> <strong>{viewCliente.ultimo_pedido ? formatDate(viewCliente.ultimo_pedido) : '—'}</strong></div>
              </div>

              <div className="border-t pt-3" style={{ borderColor: isDark ? '#4a4b4b' : '#e5e7eb' }}>
                <h4 className="text-sm font-semibold mb-3">Pedidos ({pedidos.length})</h4>
                {pedidos.length === 0 ? (
                  <p className="text-sm text-ufo-secondary text-center py-4">Nenhum pedido</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {pedidos.map(p => (
                      <div key={p.id} className={`p-3 rounded-xl text-sm ${isDark ? 'bg-ufo-dark' : 'bg-gray-50'}`}>
                        <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                          <span className="font-mono text-xs text-ufo-secondary">#{p.id.slice(0, 8)}</span>
                          <StatusBadge status={p.status} isDark={isDark} />
                        </div>
                        <div className="flex items-center justify-between flex-wrap gap-1">
                          <span className="text-xs text-ufo-secondary">{formatDate(p.data)} {p.hora}</span>
                          <span className="font-bold text-ufo-accent">{formatCurrency(p.total)}</span>
                        </div>
                        <p className="text-xs text-ufo-secondary mt-1">
                          {p.itens.map(it => `${it.quantidade}x ${it.item_nome}`).join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Btn variant="secondary" className="flex-1 justify-center" onClick={() => { setViewCliente(null); navigateTo('novo-pedido'); }}>
                  <PlusCircle size={16} /> Novo Pedido
                </Btn>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
