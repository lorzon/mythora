export const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const dateBR = (d: Date | string) =>
  new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

export const dateTimeBR = (d: Date | string) =>
  new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const GENDER_LABEL = { MASCULINO: "Masculino", FEMININO: "Feminino", NAO_INFORMADO: "Não informado" } as const;

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Aguardando pagamento",
  PAID: "Pago",
  DELIVERED: "Entregue",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  REFUNDED: "Reembolsado",
  EXPIRED: "Expirado",
};

export const PRODUCT_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Rascunho",
  PENDING: "Em análise",
  APPROVED: "Publicado",
  REJECTED: "Recusado",
  ARCHIVED: "Arquivado",
};

export const ROLE_LABEL: Record<string, string> = {
  BUYER: "Comprador",
  SELLER: "Vendedor autorizado",
  ADMIN: "Administrador",
  OWNER: "Proprietário",
};
