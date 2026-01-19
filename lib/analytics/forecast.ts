// Simple local forecasting utilities
import { getTransactions, initDB } from '../db';

// Forecast using recent average daily spend per account/category
export async function forecastSpend(horizonDays = 30) {
  await initDB();
  // get last 180 days of transactions
  const allRows = await getTransactions(10000); // get many transactions
  const cutoff = Math.floor((Date.now() - 180 * 24 * 3600 * 1000) / 1000);
  const rows = allRows.filter((r: any) => r.date >= cutoff).sort((a: any, b: any) => a.date - b.date);
  if (!rows || rows.length === 0) return { horizonDays, predictedTotal: 0, dailyAvg: 0 };

  // sum absolute negative amounts as spend
  const spends = rows.map((r: any) => Math.abs(r.amount || 0));
  const total = spends.reduce((s: number, v: number) => s + v, 0);
  const oldest = rows[0].date * 1000;
  const newest = rows[rows.length - 1].date * 1000;
  const days = Math.max(1, Math.ceil((newest - oldest) / (24 * 3600 * 1000)));
  const dailyAvg = total / days;
  return { horizonDays, predictedTotal: dailyAvg * horizonDays, dailyAvg };
}
