import { decrypt, encrypt } from "./crypto";
import { ensureSecrets } from "./secrets";

export type AccountAccess = { login: string; password: string };

/** Login e senha da conta vendida: guardados sempre criptografados (AES-256-GCM). */
export async function encryptAccess(a: AccountAccess) {
  await ensureSecrets();
  return encrypt(JSON.stringify({ login: a.login, password: a.password }));
}

export async function decryptAccess(enc: string): Promise<AccountAccess> {
  await ensureSecrets();
  return JSON.parse(decrypt(enc)) as AccountAccess;
}
