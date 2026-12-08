export function businessMinutesBetween(
  startIso: string | Date,
  endIso: string | Date,
  businessStartHour = 8,
  businessEndHour = 18.5,
) {
  const start = new Date(startIso instanceof Date ? +startIso : startIso);
  const end = new Date(endIso instanceof Date ? +endIso : endIso);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return 0;

  // Shift once to Brasília's current UTC-3 offset; UTC accessors avoid applying the host timezone twice.
  const toBrt = (date: Date) => new Date(date.getTime() - 3 * 60 * 60 * 1000);
  const startBrt = toBrt(start);
  const endBrt = toBrt(end);

  const clamp = (date: Date) => {
    const cloned = new Date(date);
    while (cloned.getUTCDay() === 0 || cloned.getUTCDay() === 6) {
      cloned.setUTCDate(cloned.getUTCDate() + 1);
      cloned.setUTCHours(Math.floor(businessStartHour), businessStartHour % 1 ? 30 : 0, 0, 0);
    }

    const hour = cloned.getUTCHours() + cloned.getUTCMinutes() / 60;
    if (hour < businessStartHour) {
      cloned.setUTCHours(Math.floor(businessStartHour), businessStartHour % 1 ? 30 : 0, 0, 0);
    } else if (hour >= businessEndHour) {
      cloned.setUTCDate(cloned.getUTCDate() + 1);
      cloned.setUTCHours(Math.floor(businessStartHour), businessStartHour % 1 ? 30 : 0, 0, 0);
      while (cloned.getUTCDay() === 0 || cloned.getUTCDay() === 6) {
        cloned.setUTCDate(cloned.getUTCDate() + 1);
      }
    }

    return cloned;
  };

  const current = clamp(startBrt);
  if (current >= endBrt) return 0;

  let total = 0;
  while (current < endBrt) {
    if (current.getUTCDay() !== 0 && current.getUTCDay() !== 6) {
      const endOfBusiness = new Date(current);
      endOfBusiness.setUTCHours(Math.floor(businessEndHour), businessEndHour % 1 ? 30 : 0, 0, 0);
      const sliceEnd = endBrt < endOfBusiness ? endBrt : endOfBusiness;
      if (sliceEnd > current) {
        total += (sliceEnd.getTime() - current.getTime()) / 60000;
      }
    }

    current.setUTCDate(current.getUTCDate() + 1);
    current.setUTCHours(Math.floor(businessStartHour), businessStartHour % 1 ? 30 : 0, 0, 0);
    while (current.getUTCDay() === 0 || current.getUTCDay() === 6) {
      current.setUTCDate(current.getUTCDate() + 1);
    }
  }

  return Math.max(0, Math.round(total));
}
const brasiliaOffset = 3 * 3600000;

export function performanceDateRange(period: string, from?: string | null, to?: string | null, now = new Date()) {
  if (period === "custom") {
    if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return null;
    const start = new Date(from + "T00:00:00-03:00");
    const end = new Date(to + "T23:59:59.999-03:00");
    if (!Number.isFinite(+start) || !Number.isFinite(+end) || end < start ||
        new Date(+start - brasiliaOffset).toISOString().slice(0, 10) !== from ||
        new Date(+end - brasiliaOffset).toISOString().slice(0, 10) !== to ||
        +end - +start > 366 * 86400000) return null;
    return { start, end };
  }
  const start = new Date(+now - brasiliaOffset);
  start.setUTCHours(0, 0, 0, 0);
  if (period === "month" || period === "quarter") {
    start.setUTCDate(1);
    if (period === "quarter") start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3);
  } else if (period !== "today") start.setUTCDate(start.getUTCDate() - 6);
  return { start: new Date(+start + brasiliaOffset), end: now };
}
