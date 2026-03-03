export interface MenuItem {
  id: string;
  nome: string;
  categoria: string;
  preco: number;
  ativo: boolean;
  data_criacao: string;
}

export interface Cliente {
  id: string;
  nome: string;
  bloco: string;
  telefone: string;
  data_cadastro: string;
  total_gasto: number;
  ultimo_pedido: string | null;
}

export type StatusPedido = 'Pendente' | 'Em Produção' | 'Entregue' | 'Cancelado';
export type FormaPagamento = 'Dinheiro' | 'PIX' | 'Cartão Débito' | 'Cartão Crédito';

export interface PedidoItem {
  id: string;
  pedido_id: string;
  item_id: string;
  item_nome: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
}

export interface Pedido {
  id: string;
  cliente_id: string;
  cliente_nome: string;
  data: string;
  hora: string;
  total: number;
  forma_pagamento: FormaPagamento;
  status: StatusPedido;
  observacoes: string;
  itens: PedidoItem[];
}

export type Page = 'dashboard' | 'pedidos' | 'novo-pedido' | 'cardapio' | 'clientes' | 'editar-pedido' | 'relatorio-diario';
