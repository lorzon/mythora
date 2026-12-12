import type { Metadata } from "next";
import { requirePageUser } from "@/lib/page-auth";
import { CartView } from "./CartView";
export const metadata: Metadata = { title: "Carrinho" };
export default async function CartPage() {
  await requirePageUser("/carrinho");
  return <CartView />;
}
