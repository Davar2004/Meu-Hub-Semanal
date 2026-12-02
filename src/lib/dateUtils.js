export const DAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const DAYS_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

export function toISODate(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso) {
  if (!iso) return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateOrIso, amount) {
  const d = typeof dateOrIso === 'string' ? parseISODate(dateOrIso) : new Date(dateOrIso);
  d.setDate(d.getDate() + amount);
  return d;
}

export function getMondayOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekDays(weekOffset = 0) {
  const monday = addDays(getMondayOfWeek(new Date()), weekOffset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    return {
      date: d,
      iso: toISODate(d),
      dow: d.getDay(),
      short: DAYS_SHORT[d.getDay()],
      full: DAYS_FULL[d.getDay()],
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
    };
  });
}

export function getNextMondayISO() {
  const d = new Date();
  const dow = d.getDay();
  const diff = dow === 0 ? 1 : 8 - dow;
  return toISODate(addDays(d, diff));
}

export function formatBrDate(iso) {
  if (!iso) return '';
  const d = parseISODate(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function formatMinutes(mins) {
  const total = Number(mins) || 0;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
