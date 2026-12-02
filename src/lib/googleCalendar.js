const BASE_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export async function fetchGoogleEvents(token, startIsoDate, endIsoDate) {
  if (!token) {
    const err = new Error('NO_TOKEN');
    err.code = 'NO_TOKEN';
    throw err;
  }

  const timeMin = `${startIsoDate}T00:00:00-03:00`;
  const timeMax = `${endIsoDate}T23:59:59-03:00`;
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '100'
  });

  const res = await fetch(`${BASE_URL}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (res.status === 401 || res.status === 403) {
    const err = new Error('TOKEN_EXPIRED');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  if (!res.ok) {
    throw new Error(`Erro Google Agenda (${res.status})`);
  }

  const data = await res.json();
  return (data.items || []).map((ev) => {
    const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
    const startRaw = ev.start?.dateTime || ev.start?.date || '';
    const endRaw = ev.end?.dateTime || ev.end?.date || '';
    const dateKey = startRaw.slice(0, 10);
    const startTime = isAllDay ? 'Dia todo' : startRaw.slice(11, 16);
    const endTime = isAllDay ? '' : endRaw.slice(11, 16);

    return {
      id: ev.id,
      title: ev.summary || '(Sem título)',
      description: ev.description || '',
      location: ev.location || '',
      dateKey,
      startTime,
      endTime,
      isAllDay,
      htmlLink: ev.htmlLink || ''
    };
  });
}

export async function createGoogleEvent(token, { title, date, startTime, durationMinutes = 60, description = '' }) {
  if (!token) {
    const err = new Error('NO_TOKEN');
    err.code = 'NO_TOKEN';
    throw err;
  }

  let body;
  if (startTime) {
    const [hh, mm] = startTime.split(':').map(Number);
    const startDate = new Date(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00-03:00`);
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000);
    const pad = (n) => String(n).padStart(2, '0');
    const formatLocalOffset = (d) => {
      // Ajusta para horário de Brasília (-03:00)
      const utcMs = d.getTime() + d.getTimezoneOffset() * 60000;
      const br = new Date(utcMs - 3 * 3600000);
      return `${br.getFullYear()}-${pad(br.getMonth() + 1)}-${pad(br.getDate())}T${pad(br.getHours())}:${pad(br.getMinutes())}:00-03:00`;
    };
    body = {
      summary: title,
      description,
      start: { dateTime: formatLocalOffset(startDate), timeZone: 'America/Sao_Paulo' },
      end: { dateTime: formatLocalOffset(endDate), timeZone: 'America/Sao_Paulo' }
    };
  } else {
    const nextDay = new Date(`${date}T12:00:00`);
    nextDay.setDate(nextDay.getDate() + 1);
    const endIso = nextDay.toISOString().slice(0, 10);
    body = {
      summary: title,
      description,
      start: { date },
      end: { date: endIso }
    };
  }

  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (res.status === 401 || res.status === 403) {
    const err = new Error('TOKEN_EXPIRED');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Falha ao criar evento: ${txt}`);
  }

  return res.json();
}

export async function deleteGoogleEvent(token, eventId) {
  if (!token) throw new Error('NO_TOKEN');
  const res = await fetch(`${BASE_URL}/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  if (res.status === 401 || res.status === 403) {
    const err = new Error('TOKEN_EXPIRED');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }
  if (!res.ok && res.status !== 204) {
    throw new Error(`Falha ao excluir evento (${res.status})`);
  }
}
