export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function formatDateId(date: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    }).format(date)
  } catch {
    return date.toISOString()
  }
}

export function renderWebLinkHtml(url: string, label: string): string {
  return `<p style="margin:16px 0 0;"><a href="${escapeHtml(url)}" style="display:inline-block;padding:10px 16px;background:#0077B6;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;">${escapeHtml(label)}</a></p>`
}

export function renderMailLayout(opts: {
  heading: string
  bodyHtml: string
  footerText?: string
}): string {
  const footer = opts.footerText ?? 'Email ini dikirim secara otomatis oleh sistem CRM Wika Beton.'

  return `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f0f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dbeafe;border-radius:8px;overflow:hidden;">
      <div style="background:#0077B6;padding:16px 24px;color:#ffffff;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;opacity:0.9;">CRM Wika Beton</div>
        <h1 style="margin:4px 0 0;font-size:18px;font-weight:700;">${escapeHtml(opts.heading)}</h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;">
        ${opts.bodyHtml}
      </div>
      <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#475569;">
        ${escapeHtml(footer)}
      </div>
    </div>
  </body>
</html>`
}
