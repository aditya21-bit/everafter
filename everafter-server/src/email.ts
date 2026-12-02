import { env } from "./env.js";

interface SendEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendAuthEmail({ to, subject, html, text }: SendEmail): Promise<{ sent: boolean; configured: boolean }> {
  if (!env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY is not set — skipping email to", to);
    return { sent: false, configured: false };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM,
      to,
      subject,
      html,
      text,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("Resend email error:", res.status, errText.slice(0, 200));
    return { sent: false, configured: true };
  }
  return { sent: true, configured: true };
}

export function codeEmailTemplate(title: string, subtitle: string, code: string, note: string) {
  return {
    text: `${title}\n\n${subtitle}\n\nYour 6-digit code: ${code}\n\n${note}\n\n— EverAfter`,
    html: `
      <div style="background:#FFF9F5;padding:32px 16px;font-family:Georgia,serif;color:#292526;">
        <div style="max-width:460px;margin:0 auto;background:#ffffff;border:1px solid #EADCCF;border-radius:20px;padding:32px;text-align:center;">
          <p style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#b96a4b;margin:0 0 8px;">EverAfter</p>
          <h1 style="font-size:28px;font-weight:500;color:#722F37;margin:0 0 12px;">${title}</h1>
          <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#574f51;margin:0 0 24px;">${subtitle}</p>
          <div style="display:inline-block;background:#FFF9F5;border:1px solid #EADCCF;border-radius:14px;padding:14px 28px;font-family:monospace;font-size:32px;font-weight:700;letter-spacing:0.28em;color:#722F37;">${code}</div>
          <p style="font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#7a7072;margin:24px 0 0;">${note}</p>
        </div>
      </div>
    `,
  };
}
