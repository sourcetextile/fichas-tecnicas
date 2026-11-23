// Edge Function "enviar-codigo": "Send Email Hook" do Supabase Auth.
//
// Com este hook ligado (Authentication -> Auth Hooks -> Send Email), o
// Supabase deixa de enviar os emails de login pelo SMTP das definições de
// Authentication e chama esta função, que envia o código pelo mesmo caminho
// da função "enviar-email" (SMTP da empresa, porto 465).
//
// Porquê: o servidor de correio pode bloquear os servidores do Supabase Auth
// (ex.: depois de tentativas com uma palavra-passe antiga) e o login fica
// preso com "HTTP 504"; as Edge Functions saem por outros endereços.
//
// Publicar SEM verificação de JWT. O pedido é autenticado aqui dentro com a
// assinatura "Standard Webhooks" do Supabase.
// Segredos (Edge Functions -> Secrets): SEND_EMAIL_HOOK_SECRET (o
// "v1,whsec_..." gerado ao criar o hook) e os mesmos SMTP_HOST, SMTP_PORT,
// SMTP_USER, SMTP_PASS, SMTP_FROM da "enviar-email"; opcional
// DOMINIOS_PERMITIDOS.
//
// Para voltar ao envio antigo basta desligar o hook no painel.
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const SEGREDO_HOOK = (Deno.env.get("SEND_EMAIL_HOOK_SECRET") ?? "").trim();
const DOMINIOS = (Deno.env.get("DOMINIOS_PERMITIDOS") ?? "sourcetextile.pt,kaizen.com")
  .split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
const TOLERANCIA_S = 5 * 60;

// O Supabase Auth espera 200 com {} em caso de sucesso, ou um erro neste formato.
function ok() {
  return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
}
function erro(status: number, mensagem: string) {
  return new Response(JSON.stringify({ error: { http_code: status, message: mensagem } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function base64ParaBytes(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesParaBase64(bytes: Uint8Array) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Standard Webhooks: assina "id.timestamp.corpo" com HMAC-SHA256; o cabeçalho
// traz uma ou mais assinaturas "v1,<base64>" separadas por espaço.
async function assinaturaValida(req: Request, corpo: string) {
  if (!SEGREDO_HOOK) return false;
  const id = req.headers.get("webhook-id") ?? "";
  const ts = req.headers.get("webhook-timestamp") ?? "";
  const assinaturas = req.headers.get("webhook-signature") ?? "";
  if (!id || !ts || !assinaturas) return false;
  const agora = Math.floor(Date.now() / 1000);
  if (!/^\d+$/.test(ts) || Math.abs(agora - Number(ts)) > TOLERANCIA_S) return false;

  let chave: Uint8Array;
  try {
    chave = base64ParaBytes(SEGREDO_HOOK.replace(/^v1,/, "").replace(/^whsec_/, ""));
  } catch {
    return false;
  }
  const k = await crypto.subtle.importKey("raw", chave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${ts}.${corpo}`)));
  const esperada = bytesParaBase64(mac);
  return assinaturas.split(" ").some((s) => {
    const [versao, valor] = s.split(",");
    return versao === "v1" && !!valor && iguais(valor, esperada);
  });
}

type Hook = {
  user?: { email?: string; new_email?: string };
  email_data?: { token?: string; token_new?: string; email_action_type?: string };
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return erro(405, "Método não permitido");

  const corpo = await req.text();
  if (!(await assinaturaValida(req, corpo))) return erro(401, "Não autorizado");

  let dados: Hook;
  try {
    dados = JSON.parse(corpo);
  } catch {
    return erro(400, "JSON inválido");
  }

  // Mudança de email: o código para o endereço novo vem em token_new.
  const acao = dados.email_data?.email_action_type ?? "";
  const mudanca = acao === "email_change" && !!dados.user?.new_email && !!dados.email_data?.token_new;
  const destino = ((mudanca ? dados.user?.new_email : dados.user?.email) ?? "").trim();
  const codigo = ((mudanca ? dados.email_data?.token_new : dados.email_data?.token) ?? "").trim();
  if (!destino || !codigo) return erro(400, "Faltam o email ou o código");

  // Só envia para os domínios com acesso à aplicação.
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(destino) ||
      !DOMINIOS.includes(destino.split("@")[1].toLowerCase())) {
    return erro(403, "Este email não tem acesso a esta aplicação.");
  }

  const cliente = new SMTPClient({
    connection: {
      hostname: Deno.env.get("SMTP_HOST") ?? "",
      port: Number(Deno.env.get("SMTP_PORT") ?? "465"),
      tls: true,
      auth: {
        username: Deno.env.get("SMTP_USER") ?? "",
        password: Deno.env.get("SMTP_PASS") ?? "",
      },
    },
  });

  const texto =
    `O teu código de acesso é: ${codigo}\n\n` +
    `Introduz este código na aplicação para entrares. É válido durante pouco tempo e só pode ser usado uma vez.\n\n` +
    `Se não pediste este código, ignora este email.\n\nSourcetextile`;
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;color:#1A1A1A;font-size:15px;line-height:1.5">` +
    `<p>O teu código de acesso é:</p>` +
    `<p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:12px 0">${codigo.replace(/[^0-9A-Za-z]/g, "")}</p>` +
    `<p>Introduz este código na aplicação para entrares. É válido durante pouco tempo e só pode ser usado uma vez.</p>` +
    `<p style="color:#666">Se não pediste este código, ignora este email.</p>` +
    `<p>Sourcetextile</p></div>`;

  try {
    await cliente.send({
      from: Deno.env.get("SMTP_FROM") ?? "",
      to: destino,
      subject: `Código de acesso: ${codigo}`,
      content: texto,
      html,
    });
    return ok();
  } catch (e) {
    console.error("Falha SMTP:", e);
    return erro(502, "Não foi possível enviar o email com o código.");
  } finally {
    try { await cliente.close(); } catch { /* já fechado */ }
  }
});
