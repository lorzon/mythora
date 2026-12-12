import { decrypt, encrypt } from "./crypto";
import { ensureSecrets } from "./secrets";

/** Valida CPF pelos dígitos verificadores. Aceita com ou sem pontuação. */
export function isValidCpf(input: string) {
  const d = input.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export const formatCpf = (d: string) => d.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");

export async function encryptCpf(cpf: string) {
  await ensureSecrets();
  return encrypt(cpf.replace(/\D/g, ""));
}

export async function decryptCpf(enc: string) {
  await ensureSecrets();
  return formatCpf(decrypt(enc));
}
