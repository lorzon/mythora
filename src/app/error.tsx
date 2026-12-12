"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x grid min-h-[50vh] place-items-center text-center">
      <div>
        <h1 className="text-2xl font-bold text-white">Algo deu errado</h1>
        <p className="mt-2 text-white/55">Tente novamente em instantes.</p>
        <button onClick={reset} className="btn-primary mt-6">Tentar novamente</button>
      </div>
    </div>
  );
}
