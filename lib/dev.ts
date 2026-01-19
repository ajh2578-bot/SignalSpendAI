import { createAccount, createBudget, createCategory, createTransaction, initDB, resetData } from './db';
import { emitEvent } from './events';
import { clearToken, clearUserId, getOrCreateUserId } from './utils/user';

type SeedTransaction = {
  accountKey: string;
  amount: number;
  merchant: string;
  category: string;
  daysAgo: number;
  note?: string;
};

export async function seedDemoData() {
  await initDB();
  await resetData();

  const userId = await getOrCreateUserId();
  const accounts: Array<{ key: string; name: string; type: string; balance: number }> = [
    { key: 'checking', name: 'Everyday Checking', type: 'checking', balance: 3842.12 },
    { key: 'savings', name: 'Weekend Savings', type: 'savings', balance: 10450.55 },
    { key: 'card', name: 'Travel Card', type: 'credit', balance: -312.48 },
  ];

  const accountIds: Record<string, string> = {};
  for (const account of accounts) {
    const id = await createAccount({
      user_id: userId,
      name: account.name,
      type: account.type,
      balance: account.balance,
      currency: 'USD',
    });
    accountIds[account.key] = id;
  }

  const categories = [
    { name: 'Housing', color: '#f97316' },
    { name: 'Food & Drink', color: '#10b981' },
    { name: 'Transport', color: '#38bdf8' },
    { name: 'Subscriptions', color: '#a855f7' },
    { name: 'Shopping', color: '#f43f5e' },
    { name: 'Income', color: '#22c55e' },
  ];

  for (const category of categories) {
    await createCategory({ user_id: userId, name: category.name, color: category.color });
  }

  const budgets = [
    { category: 'Housing', amount: 1500 },
    { category: 'Food & Drink', amount: 450 },
    { category: 'Transport', amount: 220 },
    { category: 'Subscriptions', amount: 120 },
    { category: 'Shopping', amount: 300 },
  ];

  for (const budget of budgets) {
    await createBudget({
      user_id: userId,
      category_id: budget.category,
      amount: budget.amount,
      period: 'monthly',
    });
  }

  const seedTransactions: SeedTransaction[] = [
    { accountKey: 'checking', amount: -12.8, merchant: 'Lumen Cafe', category: 'Food & Drink', daysAgo: 1 },
    { accountKey: 'checking', amount: -58.24, merchant: 'Weeknight Grocer', category: 'Food & Drink', daysAgo: 2 },
    { accountKey: 'card', amount: -129.99, merchant: 'Orbit Wireless', category: 'Subscriptions', daysAgo: 3, note: 'Family plan' },
    { accountKey: 'checking', amount: 2400, merchant: 'SignalSpend Payroll', category: 'Income', daysAgo: 4, note: 'Bi-weekly pay' },
    { accountKey: 'card', amount: -76.11, merchant: 'Metro Rail', category: 'Transport', daysAgo: 5 },
    { accountKey: 'checking', amount: -340.0, merchant: 'Sunday Home Goods', category: 'Shopping', daysAgo: 7 },
    { accountKey: 'card', amount: -49.99, merchant: 'Streamify', category: 'Subscriptions', daysAgo: 8 },
    { accountKey: 'checking', amount: -1200, merchant: 'Harbor Apartments', category: 'Housing', daysAgo: 10 },
    { accountKey: 'checking', amount: -23.7, merchant: 'Bodega', category: 'Food & Drink', daysAgo: 12 },
    { accountKey: 'card', amount: -210.33, merchant: 'City Outfitters', category: 'Shopping', daysAgo: 14 },
    { accountKey: 'savings', amount: 500, merchant: 'Auto Transfer', category: 'Income', daysAgo: 15, note: 'Weekly save' },
  ];

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  let txCount = 0;

  for (const tx of seedTransactions) {
    await createTransaction({
      user_id: userId,
      account_id: accountIds[tx.accountKey],
      amount: tx.amount,
      currency: 'USD',
      category_id: tx.category,
      merchant: tx.merchant,
      note: tx.note,
      date: Math.floor((now - tx.daysAgo * dayMs) / 1000),
      emitEvent: false,
    });
    txCount++;
  }

  if (txCount > 0) {
    emitEvent('transactions:updated', { source: 'seed', count: txCount });
  }

  return { accounts: accounts.length, categories: categories.length, transactions: txCount };
}

export async function resetLocalData() {
  await resetData();
  await clearToken();
  await clearUserId();
}
