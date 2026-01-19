import AsyncStorage from '@react-native-async-storage/async-storage';

const ALERT_KEY = 'signalspend_budget_alerts';

type AlertState = Record<string, { month: string; level: number; spent: number }>;

export type BudgetAlert = {
  title: string;
  message: string;
};

function getMonthRange(timestamp = Date.now()) {
  const now = new Date(timestamp);
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime() / 1000;
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime() / 1000;
  return { start, end };
}

function getMonthKey(timestamp = Date.now()) {
  const now = new Date(timestamp);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}`;
}

async function loadAlertState(): Promise<AlertState> {
  try {
    const json = await AsyncStorage.getItem(ALERT_KEY);
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
}

async function saveAlertState(state: AlertState) {
  try {
    await AsyncStorage.setItem(ALERT_KEY, JSON.stringify(state));
  } catch {
    // ignore cache failures
  }
}

export function buildSpendSummary(transactions: any[], now = Date.now()) {
  const range = getMonthRange(now);
  const spendByCategory: Record<string, number> = {};
  let totalSpent = 0;

  (transactions || []).forEach((tx) => {
    if (!tx?.date || tx.amount >= 0) return;
    if (tx.date < range.start || tx.date >= range.end) return;
    const cat = tx.category_id || 'Uncategorized';
    const amt = Math.abs(tx.amount);
    spendByCategory[cat] = (spendByCategory[cat] || 0) + amt;
    totalSpent += amt;
  });

  return { spendByCategory, totalSpent };
}

export async function runBudgetAlerts(params: {
  budgets: any[];
  spendByCategory: Record<string, number>;
  totalSpent: number;
  now?: number;
}): Promise<BudgetAlert[]> {
  const alerts: BudgetAlert[] = [];
  const state = await loadAlertState();
  const now = params.now || Date.now();
  const monthKey = getMonthKey(now);
  let updated = false;

  for (const budget of params.budgets || []) {
    const limit = Number(budget.amount || 0);
    if (!limit) continue;
    const spent = budget.category_id
      ? params.spendByCategory[budget.category_id] || 0
      : params.totalSpent;
    const prev = state[budget.id];
    const prevLevel = prev && prev.month === monthKey ? prev.level : 0;
    const prevSpent = prev && prev.month === monthKey ? prev.spent || 0 : 0;
    const percent = spent / limit;
    const nextLevel = percent >= 1 ? 100 : percent >= 0.9 ? 90 : 0;

    if (percent >= 1) {
      if (prevLevel < 100) {
        alerts.push({
          title: 'Budget reached',
          message: `${budget.category_id || 'All spending'} hit 100% of the monthly budget.`,
        });
      }
      if (prev && prev.month === monthKey && spent > limit && spent > prevSpent) {
        alerts.push({
          title: 'Over budget',
          message: `${budget.category_id || 'All spending'} is ${((spent / limit) * 100).toFixed(0)}% of budget.`,
        });
      }
    } else if (percent >= 0.9 && prevLevel < 90) {
      alerts.push({
        title: 'Budget at 90%',
        message: `${budget.category_id || 'All spending'} reached 90% of the monthly budget.`,
      });
    }

    state[budget.id] = { month: monthKey, level: nextLevel, spent };
    if (prevLevel !== nextLevel || prevSpent !== spent || !prev || prev.month !== monthKey) {
      updated = true;
    }
  }

  if (updated) {
    await saveAlertState(state);
  }

  return alerts;
}
