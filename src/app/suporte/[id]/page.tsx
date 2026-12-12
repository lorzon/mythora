import { requirePageUser } from "@/lib/page-auth";
import { TicketThread } from "@/components/TicketThread";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePageUser(`/suporte/${id}`);
  return (
    <div className="container-x max-w-3xl py-10">
      <TicketThread id={id} back="/suporte" />
    </div>
  );
}
