import { createTransaction } from './db';
import { emitEvent } from './events';
import { resolveApiUrl } from './config';
import { getToken } from './utils/user';

async function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(input: RequestInfo, init: RequestInit = {}, attempts = 3, baseDelay = 500) {
  let lastErr: any = null;
  for (let i = 0; i < attempts; i++) {
    try {
      if ((init as any)?.signal && (init as any).signal.aborted) throw new Error('aborted');
      const resp = await fetch(input, init as any);
      // Retry on 5xx server errors
      if (resp.status >= 500 && resp.status < 600) {
        lastErr = new Error(`server error ${resp.status}`);
        // fallthrough to retry
      } else {
        return resp;
      }
    } catch (e) {
      lastErr = e;
      if ((e as any)?.name === 'AbortError' || String(e).toLowerCase().includes('aborted')) {
        throw e;
      }
      // network error -> retry
    }
    const jitter = Math.random() * 0.5 + 0.75;
    const delay = Math.min(5000, baseDelay * Math.pow(2, i) * jitter);
    await wait(delay);
  }
  throw lastErr || new Error('fetch failed after retries');
}

export async function syncStoredTransactionsWithProgress(
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
  limit = 500
): Promise<number> {
  try {
    if (signal?.aborted) throw new Error('aborted');
    const token = await getToken();
    if (!token) return 0;

    const resp = await fetchWithRetry(resolveApiUrl('/stored_transactions'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ limit }),
      signal,
    });
    if (!resp.ok) return 0;
    const data = await resp.json();
    const txs = data.transactions || [];
    const total = txs.length;
    let count = 0;
    if (onProgress) onProgress(0, total);
    for (let i = 0; i < txs.length; i++) {
      if (signal?.aborted) throw new Error('aborted');
      const t = txs[i];
      try {
        await createTransaction({
          id: t.id,
          account_id: t.account_id,
          amount: t.amount,
          currency: t.iso_currency_code,
          merchant: t.merchant_name,
          note: t.name,
          date: t.date ? Math.floor(new Date(t.date).getTime() / 1000) : undefined,
          emitEvent: false,
        });
        count++;
      } catch {
        // ignore individual insert errors
      }
      if (onProgress) onProgress(count, total);
    }
    if (count > 0) {
      emitEvent('transactions:updated', { source: 'sync', count });
    }
    return count;
  } catch (e) {
    const err = e as any;
    if (err?.name === 'AbortError' || String(err).toLowerCase().includes('aborted')) {
      return 0;
    }
    console.warn('syncStoredTransactions error', err);
    return 0;
  }
}
export async function syncStoredTransactions(): Promise<number> {
  return syncStoredTransactionsWithProgress(undefined, undefined, 500);
}
