function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variável de ambiente ${name} não configurada`);
  return v;
}

export const env = {
  get authSecret() {
    const s = req("AUTH_SECRET");
    if (s.length < 32) throw new Error("AUTH_SECRET precisa ter pelo menos 32 caracteres");
    return s;
  },
  get appUrl() {
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
    return (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || vercel || "http://localhost:3000").replace(/\/$/, "");
  },
  get uploadDir() {
    return process.env.UPLOAD_DIR || "./storage";
  },
  /** "db" guarda imagens/APKs no banco (hospedagem sem disco); "disk" usa UPLOAD_DIR. */
  get storageDriver(): "db" | "disk" {
    // Na Vercel não existe disco permanente: usa o banco automaticamente.
    return process.env.STORAGE_DRIVER === "db" || (process.env.VERCEL && process.env.STORAGE_DRIVER !== "disk") ? "db" : "disk";
  },
  get resendKey() {
    return process.env.RESEND_API_KEY || "";
  },
  /** Sem domínio próprio, o Resend só entrega para o e-mail da sua conta Resend. */
  get emailFrom() {
    return process.env.EMAIL_FROM || "Mythora <onboarding@resend.dev>";
  },
  get ownerEmail() {
    return (process.env.OWNER_EMAIL || "").trim().toLowerCase();
  },
  get mpAccessToken() {
    return process.env.MP_ACCESS_TOKEN || "";
  },
  get mpWebhookSecret() {
    return process.env.MP_WEBHOOK_SECRET || "";
  },
  get mpClientId() {
    return process.env.MP_CLIENT_ID || "";
  },
  get mpClientSecret() {
    return process.env.MP_CLIENT_SECRET || "";
  },
  get platformFeePercent() {
    const n = Number(process.env.PLATFORM_FEE_PERCENT ?? "10");
    return Number.isFinite(n) && n >= 0 && n <= 100 ? n : 10;
  },
  get pixExpirationMinutes() {
    const n = Number(process.env.PIX_EXPIRATION_MINUTES ?? "30");
    return Number.isFinite(n) && n >= 5 ? n : 30;
  },
  get anthropicKey() {
    return process.env.ANTHROPIC_API_KEY || "";
  },
  get openaiKey() {
    return process.env.OPENAI_API_KEY || "";
  },
  get openaiImageModel() {
    return process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
  },
  get openaiImageSize() {
    return process.env.OPENAI_IMAGE_SIZE || "1536x1024";
  },
  /** Simulador de pagamento só existe em desenvolvimento e sem token do Mercado Pago. */
  get paymentSimulator() {
    return process.env.NODE_ENV !== "production" && !process.env.MP_ACCESS_TOKEN;
  },
};
