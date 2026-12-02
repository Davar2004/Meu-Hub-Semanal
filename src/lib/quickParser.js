import { addDays, toISODate } from './dateUtils';

const WEEKDAY_MAP = {
  domingo: 0, dom: 0,
  segunda: 1, seg: 1,
  terca: 2, 'terça': 2, ter: 2,
  quarta: 3, qua: 3,
  quinta: 4, qui: 4,
  sexta: 5, sex: 5,
  sabado: 6, 'sábado': 6, sab: 6
};

export function parseQuickInput(rawInput) {
  let text = (rawInput || '').trim();
  const now = new Date();
  let dueDate = null;
  let dueTime = null;
  let priority = 'media';
  let category = 'pessoal';

  // Prioridade (!alta, !baixa, urgente)
  if (/(^|\s)(!alta|urgente|alta prioridade)(\s|$)/i.test(text)) {
    priority = 'alta';
    text = text.replace(/(^|\s)(!alta|urgente|alta prioridade)(?=\s|$)/gi, ' ');
  } else if (/(^|\s)(!baixa)(\s|$)/i.test(text)) {
    priority = 'baixa';
    text = text.replace(/(^|\s)(!baixa)(?=\s|$)/gi, ' ');
  }

  // Categoria (#estudo, #trabalho, #treino, #pessoal, #saude)
  const catMatch = text.match(/#(estudo|estudos|trabalho|freela|treino|saude|saúde|pessoal|faculdade)/i);
  if (catMatch) {
    const rawCat = catMatch[1].toLowerCase();
    if (rawCat.startsWith('estud') || rawCat === 'faculdade') category = 'estudo';
    else if (rawCat === 'trabalho' || rawCat === 'freela') category = 'trabalho';
    else if (rawCat === 'treino' || rawCat.startsWith('saud')) category = 'treino';
    else category = 'pessoal';
    text = text.replace(catMatch[0], ' ');
  }

  // Horário (ex: "às 14h30", "14h", "09:15")
  const timeMatch = text.match(/(?:(?:às|as)\s*)?\b([01]?\d|2[0-3])(?:h([0-5]\d)?|:([0-5]\d))\b/i);
  if (timeMatch) {
    const hh = String(Number(timeMatch[1])).padStart(2, '0');
    const mm = timeMatch[2] || timeMatch[3] || '00';
    dueTime = `${hh}:${mm}`;
    text = text.replace(timeMatch[0], ' ');
  }

  // Data explícita dd/mm ou dd/mm/aaaa
  const explicitDate = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (explicitDate) {
    const d = Number(explicitDate[1]);
    const m = Number(explicitDate[2]) - 1;
    let y = explicitDate[3] ? Number(explicitDate[3]) : now.getFullYear();
    if (y < 100) y += 2000;
    const candidate = new Date(y, m, d);
    if (!isNaN(candidate.getTime())) {
      dueDate = toISODate(candidate);
      text = text.replace(explicitDate[0], ' ');
    }
  }

  // Hoje / Amanhã / Depois de amanhã
  if (!dueDate) {
    if (/\bdepois de amanh[ãa]\b/i.test(text)) {
      dueDate = toISODate(addDays(now, 2));
      text = text.replace(/\bdepois de amanh[ãa]\b/gi, ' ');
    } else if (/\bamanh[ãa]\b/i.test(text)) {
      dueDate = toISODate(addDays(now, 1));
      text = text.replace(/\bamanh[ãa]\b/gi, ' ');
    } else if (/\bhoje\b/i.test(text)) {
      dueDate = toISODate(now);
      text = text.replace(/\bhoje\b/gi, ' ');
    }
  }

  // Dia da semana (ex: quinta, sexta-feira, sáb)
  if (!dueDate) {
    const dowRegex = /\b(domingo|segunda(?:-feira)?|ter[çc]a(?:-feira)?|quarta(?:-feira)?|quinta(?:-feira)?|sexta(?:-feira)?|s[áa]bado|dom|seg|ter|qua|qui|sex|sab)\b/i;
    const dowMatch = text.match(dowRegex);
    if (dowMatch) {
      const key = dowMatch[1].toLowerCase().replace('-feira', '');
      const targetDow = WEEKDAY_MAP[key];
      if (targetDow !== undefined) {
        const currentDow = now.getDay();
        let diff = targetDow - currentDow;
        if (diff <= 0) diff += 7;
        dueDate = toISODate(addDays(now, diff));
        text = text.replace(dowMatch[0], ' ');
      }
    }
  }

  // Limpeza final do título
  const title = text
    .replace(/\s+/g, ' ')
    .replace(/^[,\-–:;]+|[,\-–:;]+$/g, '')
    .trim();

  return {
    title: title || rawInput.trim(),
    dueDate,
    dueTime,
    priority,
    category
  };
}
