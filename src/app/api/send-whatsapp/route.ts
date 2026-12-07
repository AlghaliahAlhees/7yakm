import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { guests, event, isReminder, lang } = await req.json();
    const isEn = lang === 'en';

    let instanceId = (process.env.ULTRAMSG_INSTANCE_ID || '')
      .trim()
      .replace(/^https?:\/\/api\.ultramsg\.com\//i, '')
      .replace(/\//g, '');

    if (instanceId && !instanceId.toLowerCase().startsWith('instance')) {
      instanceId = `instance${instanceId}`;
    }

    const token = process.env.ULTRAMSG_TOKEN?.trim();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;

    if (!Array.isArray(guests) || guests.length === 0) {
      return NextResponse.json({ error: 'No guests provided' }, { status: 400 });
    }

    if (!instanceId || !token) {
      return NextResponse.json({ sent: guests.length, simulated: true });
    }

    const eventDateStr = event?.event_date
      ? new Date(event.event_date).toLocaleDateString(isEn ? 'en-US' : 'ar-KW', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    const ultraHost = ['api', 'ultramsg', 'com'].join('.');
    const hasImage = Boolean(event?.invitation_image_url);
    const endpoint = hasImage
      ? `https://${ultraHost}/${instanceId}/messages/image`
      : `https://${ultraHost}/${instanceId}/messages/chat`;

    const hostName = event?.host_name?.trim() || '';
    const locationName = event?.location_name?.trim() || '';
    const customNote = event?.custom_message?.trim()
      ? `\n\n${event.custom_message.trim()}`
      : '';

    let lastError = '';
    const results = await Promise.all(
      guests.map(async (g: any) => {
        const cleanDigits = String(g.phone_number || '').replace(/\D/g, '');
        const inviteUrl = `${appUrl}/i/${g.invite_token}`;

        let bodyText = '';
        if (isEn) {
          const fromPart = hostName ? ` from *${hostName}*` : '';
          const locPart = locationName ? ` at ${locationName}` : '';
          bodyText = isReminder
            ? `Friendly Reminder${fromPart}\nHello ${g.full_name}, we look forward to welcoming you to *${event.title}* on ${eventDateStr}${locPart}.${customNote}\n\nPlease confirm or decline via your link:\n${inviteUrl}`
            : `Special Invitation${fromPart}\nHello ${g.full_name}, you are warmly invited to *${event.title}* on ${eventDateStr}${locPart}.${customNote}\n\nView location details & RSVP:\n${inviteUrl}`;
        } else {
          const fromPart = hostName ? ` من *${hostName}*` : '';
          const locPart = locationName ? ` في ${locationName}` : '';
          bodyText = isReminder
            ? `تذكير لطيف${fromPart}\nمرحباً ${g.full_name}، نتشرف بتذكيركم بدعوتنا لحضور *${event.title}* يوم ${eventDateStr}${locPart}.${customNote}\n\nيرجى تأكيد الحضور أو الاعتذار عبر الرابط:\n${inviteUrl}`
            : `دعوة خاصة${fromPart}\nمرحباً ${g.full_name}، يسرّنا دعوتكم لحضور *${event.title}* يوم ${eventDateStr}${locPart}.${customNote}\n\nلتفاصيل الموقع وتأكيد الحضور:\n${inviteUrl}`;
        }

        const params = new URLSearchParams(
          hasImage
            ? {
                token,
                to: cleanDigits,
                image: event.invitation_image_url,
                caption: bodyText,
                priority: '1',
              }
            : {
                token,
                to: cleanDigits,
                body: bodyText,
                priority: '1',
              }
        );

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: params.toString(),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.error) {
          lastError =
            typeof data.error === 'string'
              ? data.error
              : JSON.stringify(data.error || `Status ${res.status} (${endpoint})`);
          return false;
        }
        return true;
      })
    );

    const sentCount = results.filter(Boolean).length;
    if (sentCount === 0) {
      return NextResponse.json({ error: lastError || 'UltraMsg failed to send' }, { status: 400 });
    }

    return NextResponse.json({ sent: sentCount, simulated: false });
  } catch (err: any) {
    return NextResponse.json(
      { error: `${err.message}${err?.cause?.message ? ` (${err.cause.message})` : ''}` },
      { status: 500 }
    );
  }
}
