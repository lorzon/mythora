import Link from "next/link";
import { currentUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Logo } from "./Logo";
import { HeaderClient } from "./HeaderClient";

export async function Header() {
  const user = await currentUser();
  const cartCount = user ? await prisma.cartItem.count({ where: { userId: user.id } }) : 0;
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-ink-950/75 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center gap-4">
        <Link href="/" className="shrink-0" aria-label="Mythora — início">
          <Logo />
        </Link>
        <HeaderClient
          cartCount={cartCount}
          user={user ? { name: user.name, isSeller: hasRole(user.role, "SELLER"), isAdmin: hasRole(user.role, "ADMIN") } : null}
        />
      </div>
    </header>
  );
}
