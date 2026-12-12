"use client";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useUI } from "@/components/Toaster";

export function DeleteProductButton({ id }: { id: string }) {
  const router = useRouter();
  const { confirm, toast } = useUI();
  return (
    <button
      className="btn-danger px-2.5 py-1.5 text-xs"
      onClick={async () => {
        if (!(await confirm("O produto será removido da loja. Produtos com vendas são arquivados para manter o histórico.", { title: "Remover produto?", danger: true }))) return;
        try {
          const r = await api<{ archived: boolean }>(`/api/seller/products/${id}`, { method: "DELETE" });
          toast("success", r.archived ? "Produto arquivado" : "Produto excluído");
          router.refresh();
        } catch (e) {
          toast("error", (e as Error).message);
        }
      }}
    >
      Remover
    </button>
  );
}
