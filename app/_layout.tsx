import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { Alert, AppState } from 'react-native';
import { buildSpendSummary, runBudgetAlerts } from '../lib/budget-alerts';
import { getBudgets, getTransactions, initDB } from '../lib/db';
import { onEvent } from '../lib/events';
import { initSentry } from '../lib/sentry';
import { syncStoredTransactions } from '../lib/sync';
import { getToken } from '../lib/utils/user';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_KEY = 'signalspend_onboarded';

initSentry();

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();

  useEffect(() => {
    // Initialize local SQLite DB on app startup
    initDB().catch(err => console.warn('DB init error', err));
    let mounted = true;

    async function maybeSync() {
      try {
        const token = await getToken();
        if (!token) return;
        const count = await syncStoredTransactions();
        if (mounted && count) console.log('Synced transactions:', count);
      } catch (err) {
        console.warn('maybeSync error', err);
      }
    }

    // initial sync
    maybeSync();

    // sync on app resume
    const handler = (nextAppState: string) => {
      if (nextAppState === 'active') {
        maybeSync();
      }
    };
    const subscription = AppState.addEventListener('change', handler);

    // hourly background sync while app is running
    const iv = setInterval(() => { maybeSync(); }, 1000 * 60 * 60);

    return () => { mounted = false; subscription.remove(); clearInterval(iv); };
  }, []);

  useEffect(() => {
    let mounted = true;
    let debounceId: ReturnType<typeof setTimeout> | null = null;

    const runAlerts = async () => {
      try {
        const [budgetRows, transactions] = await Promise.all([
          getBudgets(),
          getTransactions(5000),
        ]);
        if (!mounted) return;
        const summary = buildSpendSummary(transactions || []);
        const alerts = await runBudgetAlerts({
          budgets: budgetRows || [],
          spendByCategory: summary.spendByCategory,
          totalSpent: summary.totalSpent,
        });
        alerts.forEach((alert) => Alert.alert(alert.title, alert.message));
      } catch (err) {
        console.warn('budget alert refresh error', err);
      }
    };

    const unsubscribe = onEvent('transactions:updated', () => {
      if (debounceId) clearTimeout(debounceId);
      debounceId = setTimeout(() => {
        debounceId = null;
        runAlerts();
      }, 600);
    });
    return () => {
      mounted = false;
      if (debounceId) clearTimeout(debounceId);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function checkOnboarding() {
      try {
        const done = await AsyncStorage.getItem(ONBOARDING_KEY);
        if (mounted && !done) {
          router.replace('/onboarding');
        }
      } catch {
        // ignore onboarding storage errors
      }
    }
    checkOnboarding();
    return () => {
      mounted = false;
    };
  }, [router]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="support" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
