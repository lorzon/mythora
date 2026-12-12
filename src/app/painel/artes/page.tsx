import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { AiStudio } from "@/components/panel/AiStudio";
import { dateTimeBR } from "@/lib/format";

export default async function ArtsPage() {
  const me = await requirePageUser("/painel/artes", "SELLER");
  const [uploads, arts] = await Promise.all([
    prisma.upload.findMany({ where: { ownerId: me.id, path: { startsWith: "/api/files/products/" } }, orderBy: { createdAt: "desc" }, take: 7 }),
    prisma.aiArt.findMany({ where: { ownerId: me.id }, orderBy: { createdAt: "desc" }, take: 24 }),
  ]);
  return (
    <div className="space-y-6">
      <AiStudio sourceOptions={uploads.map((u) => u.path)} gender="NAO_INFORMADO" features={[]} />
      <div className="card p-6">
        <h2 className="font-semibold text-white">Artes geradas</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {arts.map((a) => (
            <a key={a.id} href={a.resultPath} target="_blank" className="group overflow-hidden rounded-xl border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.resultPath} alt="" className="aspect-[3/2] w-full object-cover transition group-hover:scale-105" />
              <p className="p-2 text-[11px] text-white/45">{a.theme} · {dateTimeBR(a.createdAt)}</p>
            </a>
          ))}
          {!arts.length && <p className="col-span-full py-6 text-center text-white/45">Nenhuma arte ainda. Envie uma imagem e clique em “GERAR ARTE COM IA”.</p>}
        </div>
      </div>
    </div>
  );
}
