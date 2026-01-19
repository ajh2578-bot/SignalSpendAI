import React, { useEffect, useState } from 'react';
import { FlatList, StatusBar, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../../hooks/use-theme-color';
import { getAccounts, initDB } from '../../lib/db';

export default function Dashboard() {
  const [accounts, setAccounts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;
    async function load() {
      await initDB();
      const accs = await getAccounts();
      if (!mounted) return;
      setAccounts(accs || []);
      const tot = accs.reduce((sum, acc) => sum + (acc.balance || 0), 0);
      setTotal(tot);
      setLoading(false);
    }
    load();
    return () => { mounted = false; };
  }, []);

  const renderAccount = ({ item, index }) => (
    <Animated.View
      entering={FadeInUp.delay(index * 100).duration(600)}
      style={[styles.accountCard, { backgroundColor: cardColor, borderColor }]}
    >
      <View style={styles.accountHeader}>
        <Text style={[styles.accountName, { color: textColor }]}>{item.name}</Text>
        <View style={[styles.accountType, { backgroundColor: tintColor + '20' }]}>
          <Text style={[styles.accountTypeText, { color: tintColor }]}>
            {item.type || 'Checking'}
          </Text>
        </View>
      </View>
      <Text style={[styles.accountBalance, { color: textColor }]}>
        ${Number(item.balance || 0).toFixed(2)}
        <Text style={[styles.currency, { color: textColor + '80' }]}>
          {' ' + (item.currency || 'USD')}
        </Text>
      </Text>
    </Animated.View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: textColor }]}>Loading your finances...</Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <StatusBar style="auto" />

      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>SignalSpend</Text>
        <View style={[styles.totalCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.totalLabel, { color: textColor + '80' }]}>Total Balance</Text>
          <Text style={[styles.totalAmount, { color: total >= 0 ? '#10b981' : '#ef4444' }]}>
            ${Number(total).toFixed(2)}
          </Text>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(200).duration(600)} style={styles.accountsSection}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>Your Accounts</Text>
        <FlatList
          data={accounts}
          keyExtractor={(item) => item.id}
          renderItem={renderAccount}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={accounts.length === 0 ? styles.emptyContainer : null}
          ListEmptyComponent={
            <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.emptyState}>
              <Text style={[styles.emptyTitle, { color: textColor }]}>No accounts yet</Text>
              <Text style={[styles.emptySubtitle, { color: textColor + '60' }]}>
                Add your first account in Settings to get started
              </Text>
            </Animated.View>
          }
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
  },
  header: {
    marginTop: 20,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 20,
  },
  totalCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  totalAmount: {
    fontSize: 28,
    fontWeight: '800',
  },
  accountsSection: {
    flex: 1,
    paddingBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  accountCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '600',
  },
  accountType: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  accountTypeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  accountBalance: {
    fontSize: 24,
    fontWeight: '700',
  },
  currency: {
    fontSize: 16,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
});
