import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  let instanceId = (process.env.ULTRAMSG_INSTANCE_ID || '')
    .trim()
    .replace(/^https?:\/\/api\.ultramsg\.com\//i, '')
    .replace(/\//g, '');
  if (instanceId && !instanceId.toLowerCase().startsWith('instance')) {
    instanceId = `instance${instanceId}`;
  }
  const token = process.env.ULTRAMSG_TOKEN?.trim();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;

  if (!instanceId || !token) {
    return NextResponse.json({ error: 'UltraMsg not configured' }, { status: 500 });
  }

  const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();

  const { data: endedEvents } = await supabase
    .from('events')
    .select('*')
    .lt('event_date', sixHoursAgo)
    .is('report_sent_at', null);

  if (!endedEvents || endedEvents.length === 0) {
    return NextResponse.json({ processed: 0 });
  }
  const ultraHost = ['api', 'ultramsg', 'com'].join('.');
  const endpoint = `https://${ultraHost}/${instanceId}/messages/chat`;
  let sentCount = 0;

  for (const ev of endedEvents) {
    let hostPhone = (ev.host_phone || '').replace(/\D/g, '');

    if (!hostPhone && ev.host_id) {
      const { data: userRes } = await supabase.auth.admin.getUserById(ev.host_id);
      const rawPhone =
        userRes?.user?.user_metadata?.phone ||
        userRes?.user?.user_metadata?.phone_number ||
        userRes?.user?.phone ||
        '';
      hostPhone = String(rawPhone).replace(/\D/g, '');
    }

    if (!hostPhone) continue;
    if (hostPhone.length === 8) hostPhone = `965${hostPhone}`;

    const { data: guests } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', ev.id)
      .neq('status', 'replaced');

    const list = guests || [];
    const attended = list.reduce((s: number, g: any) => s + Number(g.arrived_count || 0), 0);
    const declined = list.filter((g: any) => g.status === 'declined').length;
    const reportUrl = `${appUrl}/report/${ev.id}`;

    const msg =
      `📊 *تقرير ختام المناسبة — ${ev.title}*\n\n` +
      `• إجمالي المدعوين: ${list.length}\n` +
      `• الحضور الفعلي عند البوابة: ${attended}\n` +
      `• المعتذرون: ${declined}\n\n` +
      `للاطلاع على التقرير الكامل وحفظه كـ PDF (يشمل أوقات الدخول والمعتذرين وملاحظات الضيوف):\n${reportUrl}`;

    const params = new URLSearchParams({
      token,
      to: hostPhone,
      body: msg,
      priority: '1',
    });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (res.ok) {
      await supabase
        .from('events')
        .update({ report_sent_at: new Date().toISOString() })
        .eq('id', ev.id);
      sentCount++;
    }
  }

  return NextResponse.json({ processed: endedEvents.length, sent: sentCount });
}
