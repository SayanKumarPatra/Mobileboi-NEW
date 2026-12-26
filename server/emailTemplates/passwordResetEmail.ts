export const MOBILE_BOI_EMAIL_SENDER_NAME = 'MobileBoi | মোবাইল বই';
export const MOBILE_BOI_RESET_SUBJECT = '[মোবাইল বই] আপনার পাসওয়ার্ড পুনরায় সেট করুন';
export const MOBILE_BOI_RESET_PREVIEW =
  'আপনার মোবাইল বই অ্যাকাউন্টের পাসওয়ার্ড পুনরায় সেট করার নিরাপদ লিংক।';
export const MOBILE_BOI_SITE_URL = 'https://mobileboi.web.app';
export const MOBILE_BOI_LOGO_HTTPS_URL =
  'https://mobileboi.web.app/assets/aistudio/20261226_184452_9aef5504.png';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function assertSafeResetUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Password reset link is required.');
  }
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:') {
    throw new Error('Password reset link must use HTTPS.');
  }
  return parsed.toString();
}

export interface PasswordResetEmailPayload {
  subject: string;
  senderName: string;
  previewText: string;
  html: string;
  text: string;
}

/**
 * Generates a mobile-responsive, email-client-compatible (table-based, inline CSS)
 * Bengali transactional password reset email for MobileBoi.
 *
 * Security notes:
 * - Only accepts an HTTPS reset URL generated dynamically by Firebase Auth.
 * - Escapes all interpolated URLs/attributes to prevent HTML injection.
 * - No JavaScript, tracking pixels, advertisements, or external CSS/webfonts required.
 * - Never fabricates an expiration window; states limited-time validity honestly.
 */
export function buildPasswordResetEmail(options: {
  resetUrl: string;
  year?: number;
  logoUrl?: string;
  siteUrl?: string;
}): PasswordResetEmailPayload {
  const safeResetUrl = assertSafeResetUrl(options.resetUrl);
  const safeSiteUrl = assertSafeResetUrl(options.siteUrl || MOBILE_BOI_SITE_URL);
  const safeLogoUrl = assertSafeResetUrl(options.logoUrl || MOBILE_BOI_LOGO_HTTPS_URL);
  const year = options.year ?? new Date().getFullYear();

  const escapedResetUrl = escapeHtml(safeResetUrl);
  const escapedSiteUrl = escapeHtml(safeSiteUrl);
  const escapedLogoUrl = escapeHtml(safeLogoUrl);
  const escapedPreview = escapeHtml(MOBILE_BOI_RESET_PREVIEW);

  const html = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(MOBILE_BOI_RESET_SUBJECT)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:'Noto Sans Bengali','SolaimanLipi','Hind Siliguri',Arial,Helvetica,sans-serif;color:#475569;-webkit-font-smoothing:antialiased;">
  <!-- Hidden Preview Text -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#F1F5F9;">
    ${escapedPreview}
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F1F5F9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
          <!-- Dark Navy Branded Header -->
          <tr>
            <td align="center" style="background-color:#10253A;background-image:linear-gradient(135deg,#10253A 0%,#163A63 100%);padding:24px 20px;">
              <a href="${escapedSiteUrl}" style="text-decoration:none;display:inline-block;">
                <img src="${escapedLogoUrl}" alt="MOBILE BOI — মোবাইল বই" width="180" style="display:block;max-width:180px;height:auto;border:0;outline:none;color:#FFFFFF;font-size:20px;font-weight:700;text-align:center;" />
              </a>
              <div style="margin-top:8px;font-size:12px;letter-spacing:1.2px;color:#CBD5E1;font-weight:600;">
                মোবাইল বই &nbsp;•&nbsp; MOBILE BOI
              </div>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 24px 20px 24px;">
              <!-- Lock Badge (Email-safe table layout, no SVG/JS) -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 16px auto;">
                <tr>
                  <td align="center" valign="middle" width="56" height="56" style="width:56px;height:56px;border-radius:28px;background-color:#EFF6FF;border:1px solid #DBEAFE;font-size:26px;line-height:56px;text-align:center;">
                    &#128274;
                  </td>
                </tr>
              </table>

              <h1 style="margin:0 0 16px 0;font-size:23px;line-height:1.35;font-weight:700;color:#10253A;text-align:center;">
                পাসওয়ার্ড পুনরায় সেট করুন
              </h1>

              <p style="margin:0 0 12px 0;font-size:15px;line-height:1.65;color:#10253A;font-weight:600;">
                প্রিয় পাঠক,
              </p>

              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#475569;">
                আপনার <strong>মোবাইল বই (MobileBoi)</strong> অ্যাকাউন্টের পাসওয়ার্ড পুনরায় সেট করার একটি অনুরোধ আমরা পেয়েছি।
              </p>

              <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:#475569;">
                নতুন পাসওয়ার্ড তৈরি করতে নিচের বাটনে ক্লিক করুন।
              </p>

              <!-- Primary Reset Button -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px 0;">
                <tr>
                  <td align="center">
                    <a href="${escapedResetUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;min-width:240px;max-width:100%;box-sizing:border-box;background-color:#10253A;color:#FFFFFF;text-decoration:none;font-size:16px;font-weight:600;line-height:48px;min-height:48px;padding:0 28px;border-radius:10px;text-align:center;">
                      নতুন পাসওয়ার্ড তৈরি করুন
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Honest Link Expiration Notice -->
              <p style="margin:0 0 20px 0;font-size:13px;line-height:1.6;color:#64748B;text-align:center;">
                নিরাপত্তার কারণে এই লিংকটি সীমিত সময়ের জন্য কার্যকর থাকবে।
              </p>

              <!-- Plain Text URL Fallback -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px 0;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
                <tr>
                  <td style="padding:12px 14px;">
                    <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#475569;font-weight:600;">
                      বাটনটি কাজ না করলে নিচের লিংকটি আপনার ব্রাউজারে খুলুন।
                    </p>
                    <p style="margin:0;font-size:12px;line-height:1.55;word-break:break-all;">
                      <a href="${escapedResetUrl}" style="color:#2563EB;text-decoration:underline;">${escapedResetUrl}</a>
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Account Security Box -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#EFF6FF;border:1px solid #DBEAFE;border-radius:10px;">
                <tr>
                  <td style="padding:14px;">
                    <p style="margin:0 0 6px 0;font-size:14px;line-height:1.5;font-weight:700;color:#1E3A8A;">
                      &#128737; আপনার অ্যাকাউন্টের নিরাপত্তা
                    </p>
                    <p style="margin:0 0 8px 0;font-size:13.5px;line-height:1.6;color:#1E3A8A;">
                      আপনি যদি পাসওয়ার্ড পুনরায় সেট করার এই অনুরোধটি না করে থাকেন, তাহলে ইমেইলটি উপেক্ষা করুন। আপনার রিসেট লিংক বা পাসওয়ার্ড কখনও অন্য কারও সঙ্গে শেয়ার করবেন না।
                    </p>
                    <p style="margin:0 0 8px 0;font-size:13.5px;line-height:1.6;color:#1E3A8A;">
                      মোবাইল বই কখনও ইমেইলের মাধ্যমে আপনার পাসওয়ার্ড, OTP অথবা ব্যক্তিগত নিরাপত্তা কোড জানতে চাইবে না।
                    </p>
                    <p style="margin:0;font-size:13.5px;line-height:1.6;color:#1E3A8A;">
                      শুধু মোবাইল বইয়ের অনুমোদিত ওয়েবসাইট অথবা অনুমোদিত Firebase Authentication পেজেই নতুন পাসওয়ার্ড তৈরি করুন।
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 24px 24px 24px;border-top:1px solid #E2E8F0;background-color:#FFFFFF;">
              <p style="margin:0 0 2px 0;font-size:14px;line-height:1.6;color:#475569;">
                ধন্যবাদান্তে,
              </p>
              <p style="margin:0 0 2px 0;font-size:15px;line-height:1.5;font-weight:700;color:#10253A;">
                মোবাইল বই টিম
              </p>
              <p style="margin:0 0 12px 0;font-size:13px;line-height:1.5;color:#64748B;">
                আপনার ডিজিটাল বইয়ের জগৎ।
              </p>
              <p style="margin:0 0 10px 0;font-size:13px;line-height:1.5;color:#475569;">
                <strong>ওয়েবসাইট:</strong> <a href="${escapedSiteUrl}" style="color:#2563EB;text-decoration:none;">${escapedSiteUrl}</a>
              </p>
              <p style="margin:0 0 8px 0;font-size:12px;line-height:1.55;color:#64748B;">
                এটি মোবাইল বইয়ের একটি স্বয়ংক্রিয় নিরাপত্তা সংক্রান্ত ইমেইল। অনুগ্রহ করে এই ইমেইলের উত্তর দেবেন না।
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                &copy; ${year} MobileBoi — সর্বস্বত্ব সংরক্ষিত।
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    'মোবাইল বই (MobileBoi) — পাসওয়ার্ড পুনরায় সেট করুন',
    '',
    'প্রিয় পাঠক,',
    '',
    'আপনার মোবাইল বই (MobileBoi) অ্যাকাউন্টের পাসওয়ার্ড পুনরায় সেট করার একটি অনুরোধ আমরা পেয়েছি।',
    'নতুন পাসওয়ার্ড তৈরি করতে নিচের নিরাপদ লিংকে ক্লিক করুন অথবা ব্রাউজারে খুলুন:',
    '',
    safeResetUrl,
    '',
    'নিরাপত্তার কারণে এই লিংকটি সীমিত সময়ের জন্য কার্যকর থাকবে।',
    '',
    'আপনার অ্যাকাউন্টের নিরাপত্তা:',
    '- আপনি যদি এই অনুরোধটি না করে থাকেন, তাহলে ইমেইলটি উপেক্ষা করুন।',
    '- আপনার রিসেট লিংক বা পাসওয়ার্ড কখনও অন্য কারও সঙ্গে শেয়ার করবেন না।',
    '- মোবাইল বই কখনও ইমেইলের মাধ্যমে আপনার পাসওয়ার্ড, OTP অথবা ব্যক্তিগত নিরাপত্তা কোড জানতে চাইবে না।',
    '- শুধু মোবাইল বইয়ের অনুমোদিত ওয়েবসাইট অথবা অনুমোদিত Firebase Authentication পেজেই নতুন পাসওয়ার্ড তৈরি করুন।',
    '',
    'ধন্যবাদান্তে,',
    'মোবাইল বই টিম',
    'আপনার ডিজিটাল বইয়ের জগৎ।',
    `ওয়েবসাইট: ${safeSiteUrl}`,
    '',
    'এটি মোবাইল বইয়ের একটি স্বয়ংক্রিয় নিরাপত্তা সংক্রান্ত ইমেইল। অনুগ্রহ করে এই ইমেইলের উত্তর দেবেন না।',
    `© ${year} MobileBoi — সর্বস্বত্ব সংরক্ষিত।`,
  ].join('\n');

  return {
    subject: MOBILE_BOI_RESET_SUBJECT,
    senderName: MOBILE_BOI_EMAIL_SENDER_NAME,
    previewText: MOBILE_BOI_RESET_PREVIEW,
    html,
    text,
  };
}
