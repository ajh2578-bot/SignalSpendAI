/* eslint-disable import/no-unresolved */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { emitEvent } from '../events';

const STORAGE_KEY = 'signalspend_data';

interface Data {
  users: Record<string, any>;
  accounts: Record<string, any>;
  categories: Record<string, any>;
  transactions: Record<string, any>;
  budgets: Record<string, any>;
}

async function loadData(): Promise<Data> {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  if (!json) {
    return { users: {}, accounts: {}, categories: {}, transactions: {}, budgets: {} };
  }
  const data = JSON.parse(json);
  if (!data.budgets) data.budgets = {};
  if (!data.users) data.users = {};
  if (!data.accounts) data.accounts = {};
  if (!data.categories) data.categories = {};
  if (!data.transactions) data.transactions = {};
  return data;
}

async function saveData(data: Data): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function resetData(): Promise<void> {
  await saveData({ users: {}, accounts: {}, categories: {}, transactions: {}, budgets: {} });
}

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export async function initDB(): Promise<void> {
  // No-op for JSON storage
}

export async function createAccount(data: { id?: string; user_id?: string; name: string; type?: string; balance?: number; currency?: string; meta?: string }): Promise<string> {
  const dataStore = await loadData();
  const id = data.id || generateId();
  dataStore.accounts[id] = {
    id,
    user_id: data.user_id || null,
    name: data.name,
    type: data.type || null,
    balance: data.balance || 0,
    currency: data.currency || null,
    meta: data.meta || null,
    created_at: Date.now(),
  };
  await saveData(dataStore);
  return id;
}

export async function createCategory(data: { id?: string; user_id?: string; name: string; parent_id?: string; color?: string }): Promise<string> {
  const dataStore = await loadData();
  const id = data.id || generateId();
  dataStore.categories[id] = {
    id,
    user_id: data.user_id || null,
    name: data.name,
    parent_id: data.parent_id || null,
    color: data.color || null,
    created_at: Date.now(),
  };
  await saveData(dataStore);
  return id;
}

export async function createBudget(data: { id?: string; user_id?: string; category_id?: string; amount: number; period?: string; start_date?: number; end_date?: number }): Promise<string> {
  const dataStore = await loadData();
  const id = data.id || generateId();
  dataStore.budgets[id] = {
    id,
    user_id: data.user_id || null,
    category_id: data.category_id || null,
    amount: data.amount,
    period: data.period || 'monthly',
    start_date: data.start_date || null,
    end_date: data.end_date || null,
    created_at: Date.now(),
  };
  await saveData(dataStore);
  return id;
}

export async function updateBudget(data: { id: string; category_id?: string; amount?: number; period?: string; start_date?: number; end_date?: number }): Promise<void> {
  const dataStore = await loadData();
  const existing = dataStore.budgets[data.id];
  if (!existing) return;
  dataStore.budgets[data.id] = {
    ...existing,
    category_id: data.category_id !== undefined ? data.category_id : existing.category_id,
    amount: data.amount !== undefined ? data.amount : existing.amount,
    period: data.period !== undefined ? data.period : existing.period,
    start_date: data.start_date !== undefined ? data.start_date : existing.start_date,
    end_date: data.end_date !== undefined ? data.end_date : existing.end_date,
  };
  await saveData(dataStore);
}

export async function deleteBudget(id: string): Promise<void> {
  const dataStore = await loadData();
  if (dataStore.budgets[id]) {
    delete dataStore.budgets[id];
    await saveData(dataStore);
  }
}

export async function createTransaction(data: {
  id?: string;
  user_id?: string;
  account_id?: string;
  amount: number;
  currency?: string;
  category_id?: string;
  merchant?: string;
  note?: string;
  date?: number;
  is_recurring?: number;
  emitEvent?: boolean;
}): Promise<string> {
  const dataStore = await loadData();
  const id = data.id || generateId();
  const dt = data.date || Math.floor(Date.now() / 1000);
  const record = {
    id,
    user_id: data.user_id || null,
    account_id: data.account_id || null,
    amount: data.amount,
    currency: data.currency || null,
    category_id: data.category_id || null,
    merchant: data.merchant || null,
    note: data.note || null,
    date: dt,
    is_recurring: data.is_recurring ? 1 : 0,
    created_at: Date.now(),
  };
  dataStore.transactions[id] = record;
  await saveData(dataStore);
  if (data.emitEvent !== false) {
    emitEvent('transactions:updated', { id, category_id: record.category_id, amount: record.amount, date: record.date });
  }
  return id;
}

export async function getAccounts(): Promise<any[]> {
  const dataStore = await loadData();
  return Object.values(dataStore.accounts).sort((a: any, b: any) => a.name.localeCompare(b.name));
}

export async function getCategories(): Promise<any[]> {
  const dataStore = await loadData();
  return Object.values(dataStore.categories).sort((a: any, b: any) => a.name.localeCompare(b.name));
}

export async function getBudgets(): Promise<any[]> {
  const dataStore = await loadData();
  return Object.values(dataStore.budgets).sort((a: any, b: any) => (a.created_at || 0) - (b.created_at || 0));
}

export async function getTransactions(limit = 200): Promise<any[]> {
  const dataStore = await loadData();
  return Object.values(dataStore.transactions)
    .sort((a: any, b: any) => b.date - a.date)
    .slice(0, limit);
}

export async function upsertTransactions(transactions: any[]): Promise<number> {
  const dataStore = await loadData();
  let count = 0;
  for (const tx of transactions) {
    const id = tx.transaction_id || generateId();
    if (!dataStore.transactions[id]) {
      dataStore.transactions[id] = {
        id,
        user_id: null, // will be set when syncing
        account_id: tx.account_id,
        amount: tx.amount,
        currency: tx.iso_currency_code || tx.unofficial_currency_code,
        category_id: null,
        merchant: tx.merchant_name || tx.name,
        note: tx.name,
        date: new Date(tx.date).getTime() / 1000,
        is_recurring: 0,
        created_at: Date.now(),
      };
      count++;
    }
  }
  await saveData(dataStore);
  if (count > 0) {
    emitEvent('transactions:updated', { source: 'sync', count });
  }
  return count;
}

export async function getTransactionsForUser(userId: string, limit = 500): Promise<any[]> {
  const dataStore = await loadData();
  return Object.values(dataStore.transactions)
    .filter((tx: any) => tx.user_id === userId)
    .sort((a: any, b: any) => b.date - a.date)
    .slice(0, limit);
}

export async function getCategoryTotals(): Promise<any[]> {
  const dataStore = await loadData();
  const totals: Record<string, number> = {};
  Object.values(dataStore.transactions).forEach((tx: any) => {
    const cat = tx.category_id || 'Uncategorized';
    totals[cat] = (totals[cat] || 0) + tx.amount;
  });
  return Object.entries(totals)
    .map(([category_id, total]) => ({ category_id, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
}

const DefaultDB = {
  initDB,
  createAccount,
  createCategory,
  createBudget,
  updateBudget,
  deleteBudget,
  createTransaction,
  getAccounts,
  getCategories,
  getBudgets,
  getTransactions,
  upsertTransactions,
  getTransactionsForUser,
  getCategoryTotals,
  resetData,
};

export default DefaultDB;
