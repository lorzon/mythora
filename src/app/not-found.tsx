import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <p className="font-display text-7xl font-black text-gradient-arcane">404</p>
        <h1 className="mt-3 text-2xl font-bold text-white">Esta ilha não está no mapa</h1>
        <p className="mt-2 text-white/55">A página que você procura não existe ou foi removida.</p>
        <Link href="/" className="btn-gold mt-6">Voltar ao início</Link>
      </div>
    </div>
  );
}
