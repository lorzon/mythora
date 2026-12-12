import type { Metadata } from "next";
import { ResetForm } from "@/components/PasswordRecovery";
export const metadata: Metadata = { title: "Criar nova senha", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <ResetForm token={typeof token === "string" ? token : ""} />;
}
