import { db } from './db';

const DEFAULT_SETTINGS: Record<string, string> = {
  min_withdraw: '50000',
  withdraw_fee: '10',
  deposit_fee: '5000',
  work_start: '08:00',
  work_end: '17:00',
  referral_bonus: '10000',
  cashback: '0',
  total_members: '0',
  total_transactions: '0',
  uptime: '99.9',
  satisfaction: '98',
};

export async function getSetting(key: string): Promise<string> {
  const setting = await db.systemSettings.findUnique({ where: { key } });
  if (setting) return setting.value;
  const defaultValue = DEFAULT_SETTINGS[key];
  if (defaultValue) {
    await db.systemSettings.upsert({
      where: { key },
      update: {},
      create: { key, value: defaultValue },
    });
    return defaultValue;
  }
  return '';
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const settings = await db.systemSettings.findMany();
  const result: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const s of settings) {
    result[s.key] = s.value;
  }
  // Ensure defaults exist in DB
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    if (!settings.find(s => s.key === key)) {
      await db.systemSettings.upsert({
        where: { key },
        update: {},
        create: { key, value },
      });
    }
  }
  return result;
}

export function isWithinWorkingHours(settings: Record<string, string>): boolean {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 6=Sat
  if (day === 0 || day === 6) return false;

  const startParts = (settings.work_start || '08:00').split(':');
  const endParts = (settings.work_end || '17:00').split(':');
  const startHour = parseInt(startParts[0]);
  const startMin = parseInt(startParts[1] || '0');
  const endHour = parseInt(endParts[0]);
  const endMin = parseInt(endParts[1] || '0');

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;

  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}
