import { v4 as uuidv4 } from 'uuid';
import type { MenuItem, Cliente, Pedido, PedidoItem, StatusPedido, FormaPagamento } from '../types';

const KEYS = {
  MENU: 'ufos_menu_items',
  CLIENTES: 'ufos_clientes',
  PEDIDOS: 'ufos_pedidos',
  THEME: 'ufos_theme',
  COVER: 'ufos_cover_image',
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {}
  return fallback;
}

function save<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// --- Seed default menu ---
const DEFAULT_MENU: Omit<MenuItem, 'id' | 'data_criacao'>[] = [
  { nome: 'X-Burger', categoria: 'Hambúrgueres', preco: 18.00, ativo: true },
  { nome: 'X-Salada', categoria: 'Hambúrgueres', preco: 20.00, ativo: true },
  { nome: 'X-Bacon', categoria: 'Hambúrgueres', preco: 22.00, ativo: true },
  { nome: 'X-Tudo', categoria: 'Hambúrgueres', preco: 28.00, ativo: true },
  { nome: 'X-Egg', categoria: 'Hambúrgueres', preco: 20.00, ativo: true },
  { nome: 'Smash Burger', categoria: 'Hambúrgueres', preco: 25.00, ativo: true },
  { nome: 'UFO Special', categoria: 'Hambúrgueres', preco: 32.00, ativo: true },
  { nome: 'Batata Frita P', categoria: 'Acompanhamentos', preco: 10.00, ativo: true },
  { nome: 'Batata Frita G', categoria: 'Acompanhamentos', preco: 15.00, ativo: true },
  { nome: 'Onion Rings', categoria: 'Acompanhamentos', preco: 14.00, ativo: true },
  { nome: 'Nuggets 10un', categoria: 'Acompanhamentos', preco: 16.00, ativo: true },
  { nome: 'Coca-Cola 350ml', categoria: 'Bebidas', preco: 6.00, ativo: true },
  { nome: 'Guaraná 350ml', categoria: 'Bebidas', preco: 6.00, ativo: true },
  { nome: 'Suco Natural', categoria: 'Bebidas', preco: 8.00, ativo: true },
  { nome: 'Água Mineral', categoria: 'Bebidas', preco: 4.00, ativo: true },
  { nome: 'Milkshake', categoria: 'Bebidas', preco: 15.00, ativo: true },
];

export function seedMenuIfEmpty(): MenuItem[] {
  let items = load<MenuItem[]>(KEYS.MENU, []);
  if (items.length === 0) {
    const now = new Date().toISOString();
    items = DEFAULT_MENU.map(m => ({
      ...m,
      id: uuidv4(),
      data_criacao: now,
    }));
    save(KEYS.MENU, items);
  }
  return items;
}

// --- Menu CRUD ---
export function getMenuItems(): MenuItem[] {
  return load<MenuItem[]>(KEYS.MENU, []);
}

export function addMenuItem(data: Omit<MenuItem, 'id' | 'data_criacao'>): MenuItem {
  const items = getMenuItems();
  const item: MenuItem = {
    ...data,
    id: uuidv4(),
    data_criacao: new Date().toISOString(),
  };
  items.push(item);
  save(KEYS.MENU, items);
  return item;
}

export function updateMenuItem(id: string, data: Partial<MenuItem>): MenuItem | null {
  const items = getMenuItems();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...data };
  save(KEYS.MENU, items);
  return items[idx];
}

export function deleteMenuItem(id: string): boolean {
  let items = getMenuItems();
  const len = items.length;
  items = items.filter(i => i.id !== id);
  if (items.length < len) {
    save(KEYS.MENU, items);
    return true;
  }
  return false;
}

// --- Clientes CRUD ---
export function getClientes(): Cliente[] {
  return load<Cliente[]>(KEYS.CLIENTES, []);
}

export function getClienteById(id: string): Cliente | undefined {
  return getClientes().find(c => c.id === id);
}

export function findClienteByNome(nome: string): Cliente | undefined {
  return getClientes().find(c => c.nome.toLowerCase() === nome.toLowerCase());
}

export function addCliente(data: { nome: string; bloco: string; telefone: string }): Cliente {
  const clientes = getClientes();
  const cliente: Cliente = {
    id: uuidv4(),
    nome: data.nome,
    bloco: data.bloco,
    telefone: data.telefone,
    data_cadastro: new Date().toISOString(),
    total_gasto: 0,
    ultimo_pedido: null,
  };
  clientes.push(cliente);
  save(KEYS.CLIENTES, clientes);
  return cliente;
}

export function updateCliente(id: string, data: Partial<Cliente>): Cliente | null {
  const clientes = getClientes();
  const idx = clientes.findIndex(c => c.id === id);
  if (idx === -1) return null;
  clientes[idx] = { ...clientes[idx], ...data };
  save(KEYS.CLIENTES, clientes);
  return clientes[idx];
}

export function deleteCliente(id: string): boolean {
  let clientes = getClientes();
  const len = clientes.length;
  clientes = clientes.filter(c => c.id !== id);
  if (clientes.length < len) {
    save(KEYS.CLIENTES, clientes);
    return true;
  }
  return false;
}

function recalcClienteTotals(clienteId: string) {
  const pedidos = getPedidos().filter(p => p.cliente_id === clienteId && p.status !== 'Cancelado');
  const total_gasto = pedidos.reduce((sum, p) => sum + p.total, 0);
  const sorted = pedidos.sort((a, b) => new Date(b.data + 'T' + b.hora).getTime() - new Date(a.data + 'T' + a.hora).getTime());
  const ultimo_pedido = sorted.length > 0 ? sorted[0].data : null;
  updateCliente(clienteId, { total_gasto, ultimo_pedido });
}

// --- Pedidos CRUD ---
export function getPedidos(): Pedido[] {
  return load<Pedido[]>(KEYS.PEDIDOS, []);
}

export function getPedidoById(id: string): Pedido | undefined {
  return getPedidos().find(p => p.id === id);
}

export function addPedido(data: {
  cliente_id: string;
  cliente_nome: string;
  forma_pagamento: FormaPagamento;
  observacoes: string;
  itens: { item_id: string; item_nome: string; quantidade: number; preco_unitario: number }[];
}): Pedido {
  const pedidos = getPedidos();
  const now = new Date();
  const pedidoId = uuidv4();
  
  const itens: PedidoItem[] = data.itens.map(i => ({
    id: uuidv4(),
    pedido_id: pedidoId,
    item_id: i.item_id,
    item_nome: i.item_nome,
    quantidade: i.quantidade,
    preco_unitario: i.preco_unitario,
    subtotal: i.quantidade * i.preco_unitario,
  }));

  const total = itens.reduce((sum, i) => sum + i.subtotal, 0);

  const pedido: Pedido = {
    id: pedidoId,
    cliente_id: data.cliente_id,
    cliente_nome: data.cliente_nome,
    data: now.toISOString().split('T')[0],
    hora: now.toTimeString().slice(0, 5),
    total,
    forma_pagamento: data.forma_pagamento,
    status: 'Pendente',
    observacoes: data.observacoes,
    itens,
  };

  pedidos.push(pedido);
  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(data.cliente_id);
  return pedido;
}

export function updatePedidoStatus(id: string, status: StatusPedido): Pedido | null {
  const pedidos = getPedidos();
  const idx = pedidos.findIndex(p => p.id === id);
  if (idx === -1) return null;
  pedidos[idx].status = status;
  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(pedidos[idx].cliente_id);
  return pedidos[idx];
}

export function updatePedido(id: string, data: {
  forma_pagamento?: FormaPagamento;
  observacoes?: string;
  status?: StatusPedido;
  itens?: { item_id: string; item_nome: string; quantidade: number; preco_unitario: number }[];
}): Pedido | null {
  const pedidos = getPedidos();
  const idx = pedidos.findIndex(p => p.id === id);
  if (idx === -1) return null;

  if (data.forma_pagamento) pedidos[idx].forma_pagamento = data.forma_pagamento;
  if (data.observacoes !== undefined) pedidos[idx].observacoes = data.observacoes;
  if (data.status) pedidos[idx].status = data.status;

  if (data.itens) {
    const pedidoId = pedidos[idx].id;
    const itens: PedidoItem[] = data.itens.map(i => ({
      id: uuidv4(),
      pedido_id: pedidoId,
      item_id: i.item_id,
      item_nome: i.item_nome,
      quantidade: i.quantidade,
      preco_unitario: i.preco_unitario,
      subtotal: i.quantidade * i.preco_unitario,
    }));
    pedidos[idx].itens = itens;
    pedidos[idx].total = itens.reduce((sum, i) => sum + i.subtotal, 0);
  }

  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(pedidos[idx].cliente_id);
  return pedidos[idx];
}

export function deletePedido(id: string): boolean {
  let pedidos = getPedidos();
  const pedido = pedidos.find(p => p.id === id);
  if (!pedido) return false;
  pedidos = pedidos.filter(p => p.id !== id);
  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(pedido.cliente_id);
  return true;
}

// --- Dashboard Metrics ---
export interface DashboardMetrics {
  faturamentoDiario: number;
  faturamentoMensal: number;
  ticketMedio: number;
  totalPedidos: number;
  totalPedidosHoje: number;
  produtoMaisVendido: { nome: string; quantidade: number } | null;
  pedidosPorStatus: Record<string, number>;
  faturamentoPorDia: { data: string; valor: number }[];
}

export function getDashboardMetrics(): DashboardMetrics {
  const pedidos = getPedidos();
  const hoje = new Date().toISOString().split('T')[0];
  const mesAtual = hoje.slice(0, 7);

  const pedidosAtivos = pedidos.filter(p => p.status !== 'Cancelado');
  const pedidosHoje = pedidosAtivos.filter(p => p.data === hoje);
  const pedidosMes = pedidosAtivos.filter(p => p.data.startsWith(mesAtual));

  const faturamentoDiario = pedidosHoje.reduce((s, p) => s + p.total, 0);
  const faturamentoMensal = pedidosMes.reduce((s, p) => s + p.total, 0);
  const ticketMedio = pedidosAtivos.length > 0
    ? pedidosAtivos.reduce((s, p) => s + p.total, 0) / pedidosAtivos.length
    : 0;

  // Produto mais vendido
  const itemCount: Record<string, { nome: string; quantidade: number }> = {};
  pedidosAtivos.forEach(p => {
    p.itens.forEach(i => {
      if (!itemCount[i.item_id]) {
        itemCount[i.item_id] = { nome: i.item_nome, quantidade: 0 };
      }
      itemCount[i.item_id].quantidade += i.quantidade;
    });
  });
  const produtoMaisVendido = Object.values(itemCount).sort((a, b) => b.quantidade - a.quantidade)[0] || null;

  // Pedidos por status
  const pedidosPorStatus: Record<string, number> = {};
  pedidos.forEach(p => {
    pedidosPorStatus[p.status] = (pedidosPorStatus[p.status] || 0) + 1;
  });

  // Faturamento últimos 7 dias
  const faturamentoPorDia: { data: string; valor: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const valor = pedidosAtivos.filter(p => p.data === ds).reduce((s, p) => s + p.total, 0);
    faturamentoPorDia.push({ data: ds, valor });
  }

  return {
    faturamentoDiario,
    faturamentoMensal,
    ticketMedio,
    totalPedidos: pedidos.length,
    totalPedidosHoje: pedidosHoje.length,
    produtoMaisVendido,
    pedidosPorStatus,
    faturamentoPorDia,
  };
}

// --- Daily Report ---
export interface DailyReport {
  data: string;
  totalPedidos: number;
  pedidosEntregues: number;
  pedidosCancelados: number;
  pedidosPendentes: number;
  pedidosEmProducao: number;
  faturamento: number;
  ticketMedio: number;
  pedidos: Pedido[];
  itensMaisVendidos: { nome: string; quantidade: number; receita: number }[];
  formaPagamentoBreakdown: Record<string, { count: number; total: number }>;
}

export function getDailyReport(date: string): DailyReport {
  const pedidos = getPedidos().filter(p => p.data === date);
  const ativos = pedidos.filter(p => p.status !== 'Cancelado');
  const faturamento = ativos.reduce((s, p) => s + p.total, 0);
  
  const itemCount: Record<string, { nome: string; quantidade: number; receita: number }> = {};
  ativos.forEach(p => {
    p.itens.forEach(i => {
      if (!itemCount[i.item_id]) {
        itemCount[i.item_id] = { nome: i.item_nome, quantidade: 0, receita: 0 };
      }
      itemCount[i.item_id].quantidade += i.quantidade;
      itemCount[i.item_id].receita += i.subtotal;
    });
  });

  const formaPagamentoBreakdown: Record<string, { count: number; total: number }> = {};
  ativos.forEach(p => {
    if (!formaPagamentoBreakdown[p.forma_pagamento]) {
      formaPagamentoBreakdown[p.forma_pagamento] = { count: 0, total: 0 };
    }
    formaPagamentoBreakdown[p.forma_pagamento].count++;
    formaPagamentoBreakdown[p.forma_pagamento].total += p.total;
  });

  return {
    data: date,
    totalPedidos: pedidos.length,
    pedidosEntregues: pedidos.filter(p => p.status === 'Entregue').length,
    pedidosCancelados: pedidos.filter(p => p.status === 'Cancelado').length,
    pedidosPendentes: pedidos.filter(p => p.status === 'Pendente').length,
    pedidosEmProducao: pedidos.filter(p => p.status === 'Em Produção').length,
    faturamento,
    ticketMedio: ativos.length > 0 ? faturamento / ativos.length : 0,
    pedidos: pedidos.sort((a, b) => a.hora.localeCompare(b.hora)),
    itensMaisVendidos: Object.values(itemCount).sort((a, b) => b.quantidade - a.quantidade),
    formaPagamentoBreakdown,
  };
}

export function getAvailableDates(): string[] {
  const pedidos = getPedidos();
  const dates = new Set(pedidos.map(p => p.data));
  return Array.from(dates).sort((a, b) => b.localeCompare(a));
}

// --- Theme ---
export function getTheme(): 'dark' | 'light' {
  return (localStorage.getItem(KEYS.THEME) as 'dark' | 'light') || 'dark';
}

export function setTheme(theme: 'dark' | 'light') {
  localStorage.setItem(KEYS.THEME, theme);
}

// --- Cover Image ---
export function getCoverImage(): string | null {
  return localStorage.getItem(KEYS.COVER) || null;
}

export function setCoverImage(dataUrl: string) {
  localStorage.setItem(KEYS.COVER, dataUrl);
}

export function removeCoverImage() {
  localStorage.removeItem(KEYS.COVER);
}
