export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureSecrets } = await import("./lib/secrets");
  await ensureSecrets().catch((e) => console.error("[segredos]", e));
  // Na Vercel o servidor não fica ligado o tempo todo: lá quem chama a troca de senha é o Cron diário (vercel.json).
  if (process.env.VERCEL || process.env.DISABLE_PASSWORD_ROTATION === "true") return;
  const { startOwnerPasswordScheduler } = await import("./lib/owner-password");
  startOwnerPasswordScheduler();
}
