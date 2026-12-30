/* POST /api/inquiry: mails the landing page's inquiry form to the company inbox through Resend.
   Env: RESEND_API_KEY (required), INQUIRY_TO, INQUIRY_FROM (optional). Never log what the visitor typed. */
const json = (status, error) => Response.json(error ? { ok: false, error } : { ok: true }, { status, headers: { 'Cache-Control': 'no-store' } });
const line = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max + 1) : '');

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json(405, 'method');

    /* only our own page may post here */
    let from = '';
    try { from = new URL(request.headers.get('origin')).host; } catch { /* no or broken Origin */ }
    if (!from || from !== (request.headers.get('x-forwarded-host') || request.headers.get('host'))) return json(403, 'origin');

    let d;
    try {
      const raw = await request.text();
      if (raw.length > 8000) return json(413, 'size');
      d = JSON.parse(raw);
    } catch { return json(400, 'json'); }
    if (!d || typeof d !== 'object') return json(400, 'json');
    if (d.website) return json(200); /* the hidden field: only bots fill it in */

    const name = line(d.name, 50), org = line(d.org, 100), phone = line(d.phone, 20), email = line(d.email, 254);
    const message = typeof d.message === 'string' ? d.message.replace(/\r\n?/g, '\n').trim() : '';
    const digits = phone.replace(/\D/g, '').length;
    /* only the phone number is required */
    if (name.length > 50 || org.length > 100 || phone.length > 20 || !/^[\d\s()+.-]+$/.test(phone) || digits < 8 || digits > 13 ||
        email.length > 254 || (email && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) || message.length > 500 || d.agree !== true || d.overseas !== true) return json(400, 'fields');

    const key = process.env.RESEND_API_KEY;
    if (!key) { console.error('inquiry: RESEND_API_KEY is not set'); return json(503, 'setup'); }

    const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
    if (typeof d.id === 'string' && /^[\w-]{8,64}$/.test(d.id)) headers['Idempotency-Key'] = `inquiry/${d.id}`; /* a retry never mails twice */
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers, signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          from: process.env.INQUIRY_FROM || 'PROT 홈페이지 <onboarding@resend.dev>',
          to: [process.env.INQUIRY_TO || 'contact@prot.co.kr'],
          ...(email && { reply_to: [email] }),
          subject: `[도입 문의] ${[org, name].filter(Boolean).join(' · ') || '헬스장명 미입력'}`,
          text: `홈페이지에서 도입 문의가 들어왔습니다.\n${email ? '이 메일에 답장하면 문의하신 분께 바로 전달됩니다.' : '이메일을 남기지 않았으니 전화로 답변해 주세요.'}\n\n연락처: ${phone}\n헬스장명: ${org || '(미입력)'}\n성명: ${name || '(미입력)'}\n이메일: ${email || '(미입력)'}\n\n문의내용:\n${message || '(내용 없음)'}\n\n개인정보 수집·이용 동의: 동의함\n개인정보 국외 이전 동의: 동의함\n`,
        }),
      });
      if (res.ok) return json(200);
      console.error('inquiry: Resend answered', res.status);
    } catch (e) { console.error('inquiry: Resend unreachable', e.name); }
    return json(502, 'send');
  },
};
