import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../../hooks/use-theme-color';
import { API_BASE_URL, APP_ENV } from '../../lib/config';
import { resetLocalData, seedDemoData } from '../../lib/dev';
import { createAccount, createCategory, initDB } from '../../lib/db';
import { syncStoredTransactionsWithProgress } from '../../lib/sync';
import { clearToken, getToken } from '../../lib/utils/user';

export default function Settings() {
  const router = useRouter();
  const [acctName, setAcctName] = useState('');
  const [acctCurrency, setAcctCurrency] = useState('USD');
  const [catName, setCatName] = useState('');
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [progressDone, setProgressDone] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [devStatus, setDevStatus] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  const addAccount = async () => {
    if (!acctName.trim()) return Alert.alert('Account name required');
    try {
      await initDB();
      await createAccount({ name: acctName.trim(), currency: acctCurrency.trim() });
      setAcctName('');
      Alert.alert('Success', 'Account added successfully');
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  const addCategory = async () => {
    if (!catName.trim()) return Alert.alert('Category name required');
    try {
      await initDB();
      await createCategory({ name: catName.trim() });
      setCatName('');
      Alert.alert('Success', 'Category added successfully');
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  const connectBank = async () => {
    try {
      const token = await getToken();
      if (!token) {
        Alert.alert('Not logged in', 'Please login first to connect your bank');
        router.push('/login');
        return;
      }
      router.push('/plaid_link');
    } catch {
      Alert.alert('Error', 'Could not open bank connection');
    }
  };

  const logout = async () => {
    await clearToken();
    Alert.alert('Logged out', 'You have been logged out successfully');
    router.replace('/');
  };

  const syncTransactions = async () => {
    try {
      setSyncStatus('Syncing...');
      setSyncing(true);
      setProgressDone(0);
      setProgressTotal(0);
      const controller = new AbortController();
      abortRef.current = controller;
      const inserted = await syncStoredTransactionsWithProgress((done, total) => {
        setProgressDone(done);
        setProgressTotal(total);
        setSyncStatus(`Syncing ${done}/${total}`);
      }, controller.signal, 500);
      setLastSyncAt(Date.now());
      setSyncStatus(`Synced ${inserted} transactions`);
      setSyncing(false);
      abortRef.current = null;
      Alert.alert('Sync Complete', `${inserted} transactions synced`);
    } catch (e) {
      setSyncing(false);
      abortRef.current = null;
      setSyncStatus('Sync failed');
      Alert.alert('Sync Error', String(e));
    }
  };

  const cancelSync = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      setSyncing(false);
      setSyncStatus('Cancelled');
      abortRef.current = null;
    }
  };

  const runSeedDemo = async () => {
    try {
      setDevStatus('Seeding demo data...');
      const result = await seedDemoData();
      const message = `Seeded ${result.accounts} accounts, ${result.categories} categories, ${result.transactions} transactions.`;
      setDevStatus(message);
      Alert.alert('Demo data ready', message);
    } catch (e) {
      setDevStatus('Seed failed');
      Alert.alert('Seed error', String(e));
    }
  };

  const runResetData = async () => {
    try {
      setDevStatus('Clearing local data...');
      await resetLocalData();
      setDevStatus('Local data cleared');
      Alert.alert('Cleared', 'Local data and auth state removed.');
    } catch (e) {
      setDevStatus('Clear failed');
      Alert.alert('Clear error', String(e));
    }
  };

  const confirmSeedDemo = () => {
    Alert.alert(
      'Seed demo data',
      'This will replace your local data with sample accounts and transactions.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Seed', onPress: runSeedDemo },
      ]
    );
  };

  const confirmResetData = () => {
    Alert.alert(
      'Clear local data',
      'This will remove local accounts, transactions, and auth tokens.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: runResetData },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Settings</Text>
          <Text style={[styles.subtitle, { color: textColor + '60' }]}>
            Manage your accounts and preferences
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(600)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Account Management</Text>

          <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.cardTitle, { color: textColor }]}>Add Account</Text>
            <View style={styles.inputRow}>
              <TextInput
                placeholder="Account name"
                placeholderTextColor={textColor + '40'}
                value={acctName}
                onChangeText={setAcctName}
                style={[styles.input, { color: textColor, borderColor }]}
              />
              <TextInput
                placeholder="Currency"
                placeholderTextColor={textColor + '40'}
                value={acctCurrency}
                onChangeText={setAcctCurrency}
                style={[styles.currencyInput, { color: textColor, borderColor }]}
              />
            </View>
            <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={addAccount}>
              <Ionicons name="add-circle" size={20} color="white" />
              <Text style={styles.buttonText}>Create Account</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.cardTitle, { color: textColor }]}>Add Category</Text>
            <TextInput
              placeholder="Category name"
              placeholderTextColor={textColor + '40'}
              value={catName}
              onChangeText={setCatName}
              style={[styles.input, { color: textColor, borderColor }]}
            />
            <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={addCategory}>
              <Ionicons name="add-circle" size={20} color="white" />
              <Text style={styles.buttonText}>Create Category</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Bank Connection</Text>
          <TouchableOpacity style={[styles.card, styles.bankCard, { backgroundColor: cardColor, borderColor }]} onPress={connectBank}>
            <Ionicons name="link" size={24} color={tintColor} />
            <View style={styles.bankCardContent}>
              <Text style={[styles.cardTitle, { color: textColor }]}>Connect Bank Account</Text>
              <Text style={[styles.cardSubtitle, { color: textColor + '60' }]}>
                Link your bank for automatic transaction import
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={textColor + '40'} />
          </TouchableOpacity>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(600).duration(600)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Data Sync</Text>
          <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            {!syncing ? (
              <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={syncTransactions}>
                <Ionicons name="sync" size={20} color="white" />
                <Text style={styles.buttonText}>Sync Transactions</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.syncProgress}>
                <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: progressTotal > 0 ? `${Math.round((progressDone / progressTotal) * 100)}%` : '0%', backgroundColor: tintColor }
                    ]}
                  />
                </View>
                <View style={styles.syncControls}>
                  <Text style={[styles.syncStatus, { color: textColor }]}>{syncStatus}</Text>
                  <TouchableOpacity onPress={cancelSync} style={[styles.cancelButton, { borderColor }]}>
                    <Text style={[styles.cancelText, { color: textColor }]}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {lastSyncAt && (
              <Text style={[styles.lastSync, { color: textColor + '60' }]}>
                Last sync: {new Date(lastSyncAt).toLocaleString()}
              </Text>
            )}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(800).duration(600)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Account</Text>
          <View style={styles.accountActions}>
            <TouchableOpacity style={[styles.accountButton, { backgroundColor: cardColor, borderColor }]} onPress={() => router.push('/login')}>
              <Ionicons name="person" size={20} color={tintColor} />
              <Text style={[styles.accountButtonText, { color: textColor }]}>Login / Register</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.accountButton, { backgroundColor: cardColor, borderColor }]} onPress={() => router.push('/support')}>
              <Ionicons name="help-circle" size={20} color={tintColor} />
              <Text style={[styles.accountButtonText, { color: textColor }]}>Support</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.logoutButton, { borderColor: '#ef4444' }]} onPress={logout}>
              <Ionicons name="log-out" size={20} color="#ef4444" />
              <Text style={[styles.logoutText]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {__DEV__ && (
          <Animated.View entering={FadeInUp.delay(1000).duration(600)} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Developer Tools</Text>
            <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
              <View style={styles.devRow}>
                <Text style={[styles.devLabel, { color: textColor + '60' }]}>Environment</Text>
                <Text style={[styles.devValue, { color: textColor }]}>{APP_ENV}</Text>
              </View>
              <View style={styles.devRow}>
                <Text style={[styles.devLabel, { color: textColor + '60' }]}>API Base URL</Text>
                <Text style={[styles.devValue, { color: textColor }]}>{API_BASE_URL}</Text>
              </View>
              <View style={styles.devActions}>
                <TouchableOpacity style={[styles.devButton, { backgroundColor: tintColor }]} onPress={confirmSeedDemo}>
                  <Text style={styles.devButtonText}>Seed Demo Data</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.devButton, styles.devButtonOutline, { borderColor: tintColor }]}
                  onPress={confirmResetData}
                >
                  <Text style={[styles.devButtonOutlineText, { color: tintColor }]}>Clear Local Data</Text>
                </TouchableOpacity>
              </View>
              {devStatus && (
                <Text style={[styles.devStatus, { color: textColor + '60' }]}>{devStatus}</Text>
              )}
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  cardSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  currencyInput: {
    width: 80,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  bankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  bankCardContent: {
    flex: 1,
    marginLeft: 12,
  },
  syncProgress: {
    alignItems: 'center',
  },
  progressBar: {
    height: 4,
    width: '100%',
    borderRadius: 2,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  syncControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  syncStatus: {
    fontSize: 16,
    fontWeight: '500',
  },
  cancelButton: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '500',
  },
  lastSync: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  accountActions: {
    gap: 12,
  },
  accountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  accountButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#fef2f2',
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
  },
  devRow: {
    marginBottom: 12,
  },
  devLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  devValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  devActions: {
    gap: 10,
    marginTop: 8,
  },
  devButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  devButtonOutline: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  devButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
  },
  devButtonOutlineText: {
    fontSize: 15,
    fontWeight: '600',
  },
  devStatus: {
    marginTop: 10,
    fontSize: 13,
    textAlign: 'center',
  },
});
