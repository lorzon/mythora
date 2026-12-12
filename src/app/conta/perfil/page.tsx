import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { ROLE_LABEL } from "@/lib/format";
import { ProfileForm } from "./ProfileForm";

export default async function ProfilePage() {
  const me = await requirePageUser("/conta/perfil");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { name: true, email: true, bio: true, role: true } });
  return (
    <div>
      <h2 className="section-title text-2xl">Perfil e segurança</h2>
      <p className="mt-1 text-sm text-white/50">{user.email} · {ROLE_LABEL[user.role]}</p>
      <ProfileForm name={user.name} bio={user.bio ?? ""} isSeller={user.role !== "BUYER"} />
    </div>
  );
}
