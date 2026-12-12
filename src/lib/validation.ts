import { z } from "zod";

const password = z
  .string()
  .min(10, "A senha precisa ter pelo menos 10 caracteres")
  .max(128)
  .regex(/[A-Za-z]/, "A senha precisa ter letras")
  .regex(/[0-9]/, "A senha precisa ter números");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(60),
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(160),
  password,
  acceptTerms: z.literal(true, { message: "Você precisa aceitar os termos" }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha").max(128),
});

const imagePath = z.string().regex(/^\/api\/files\/[a-z0-9/_.-]+$/i, "Imagem inválida");

export const productSchema = z.object({
  title: z.string().trim().min(4, "Título muito curto").max(90),
  shortDescription: z.string().trim().min(10, "Resumo muito curto").max(180),
  description: z.string().trim().min(30, "Descreva melhor o produto (mínimo 30 caracteres)").max(6000),
  categoryId: z.string().min(1, "Escolha uma categoria"),
  priceCents: z.number().int().min(100, "Preço mínimo R$ 1,00").max(10_000_00),
  compareAtCents: z.number().int().min(0).max(10_000_00).nullable().optional(),
  stock: z.number().int().min(0).max(9999),
  gender: z.enum(["MASCULINO", "FEMININO", "NAO_INFORMADO"]),
  features: z.array(z.object({ label: z.string().trim().min(1).max(40), value: z.string().trim().min(1).max(120) })).max(20),
  faq: z.array(z.object({ q: z.string().trim().min(3).max(160), a: z.string().trim().min(2).max(800) })).max(15),
  images: z.array(imagePath).max(10),
  accountContents: z.string().trim().max(4000).optional().default(""),
  accountLogin: z.string().trim().max(120).optional().default(""),
  accountPassword: z.string().max(120).optional().default(""),
  videoUrls: z
    .array(z.string().trim().url("Link de vídeo inválido").max(300).refine((u) => u.startsWith("https://"), "O link do vídeo precisa começar com https://"))
    .max(5)
    .optional()
    .default([]),
  roblox: z
    .object({
      userId: z.string().regex(/^\d+$/),
      username: z.string().max(40),
      displayName: z.string().max(60),
      avatarUrl: z.string().url().nullable(),
      headshotUrl: z.string().url().nullable(),
    })
    .nullable()
    .optional(),
  submit: z.boolean().optional(),
});

export const reviewSchema = z.object({
  orderId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Escreva um comentário").max(1000),
});

export const ticketSchema = z.object({
  subject: z.string().trim().min(4).max(120),
  message: z.string().trim().min(10, "Descreva o problema").max(4000),
  orderCode: z.string().trim().max(20).optional().or(z.literal("")),
});

export const reportSchema = z.object({
  productId: z.string().min(1),
  reason: z.enum(["conteudo_proibido", "golpe", "informacao_falsa", "direitos_autorais", "outro"]),
  details: z.string().trim().max(1000).optional(),
});

export const aiArtSchema = z.object({
  sourceImage: imagePath,
  theme: z.enum(["auto", "fantasia", "epico", "cinematografico", "sombrio", "tropical", "mistico", "futurista"]),
  title: z.string().trim().max(60).optional(),
  gender: z.enum(["MASCULINO", "FEMININO", "NAO_INFORMADO"]).default("NAO_INFORMADO"),
  features: z.array(z.string().max(120)).max(12).default([]),
  robloxAvatarUrl: z.string().url().nullable().optional(),
  variation: z.number().int().min(0).max(1000).default(0),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email("E-mail inválido").max(160) });
export const resetSchema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/, "Link inválido"), password });

export const sellerCpfSchema = z.object({ cpf: z.string().trim().max(20) });
