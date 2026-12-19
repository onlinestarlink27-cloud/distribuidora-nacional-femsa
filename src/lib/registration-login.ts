import { z } from "zod";

export const registrationPassword = z.string().min(8, "Use pelo menos 8 caracteres.").refine(value => new TextEncoder().encode(value).length <= 72, "A senha é muito longa.");
export const registrationDocument = z.string().transform(value => value.replace(/\D/g, "")).refine(value => value.length === 11 || value.length === 14, "Informe seu CPF ou CNPJ completo.");
export const registrationLogin = z.object({ document: registrationDocument, password: registrationPassword });
export function registrationTrackingUrl(data: { id: string; token: string }) {
  const uuid = z.string().uuid();
  const result = z.object({ id: uuid, token: uuid }).parse(data);
  return `/cadastro#cadastro=${result.id}&chave=${result.token}`;
}
