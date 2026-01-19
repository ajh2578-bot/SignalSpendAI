import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../../hooks/use-theme-color';
import { getTransactions, initDB } from '../../lib/db';

export default function Transactions() {
  const router = useRouter();
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const incomeColor = useThemeColor({}, 'income');
  const expenseColor = useThemeColor({}, 'expense');
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;
    async function load() {
      await initDB();
      const rows = await getTransactions(200);
      if (!mounted) return;
      setTxs(rows || []);
      setLoading(false);
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const formatDate = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  };

  const renderTransaction = ({ item, index }) => {
    const isIncome = item.amount > 0;
    const amountColor = isIncome ? incomeColor : expenseColor;

    return (
      <Animated.View
        entering={FadeInUp.delay(index * 50).duration(400)}
        layout={Layout.springify()}
        style={[styles.transactionCard, { backgroundColor: cardColor, borderColor }]}
      >
        <View style={styles.transactionLeft}>
          <Text style={[styles.merchant, { color: textColor }]}>
            {item.merchant || item.name || 'Unknown'}
          </Text>
          <Text style={[styles.category, { color: textColor + '60' }]}>
            {item.category_id || 'Uncategorized'} - {formatDate(item.date)}
          </Text>
          {item.note && (
            <Text style={[styles.note, { color: textColor + '80' }]}>
              {item.note}
            </Text>
          )}
        </View>
        <View style={styles.transactionRight}>
          <Text style={[styles.amount, { color: amountColor }]}>
            {isIncome ? '+' : ''}${Math.abs(item.amount).toFixed(2)}
          </Text>
          <Text style={[styles.currency, { color: textColor + '60' }]}>
            {item.currency || 'USD'}
          </Text>
        </View>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: textColor }]}>Loading transactions...</Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>Transactions</Text>
        <Text style={[styles.subtitle, { color: textColor + '60' }]}>
          {txs.length} transaction{txs.length !== 1 ? 's' : ''}
        </Text>
      </Animated.View>

      <FlatList
        data={txs}
        keyExtractor={(i) => i.id}
        renderItem={renderTransaction}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={txs.length === 0 ? styles.emptyContainer : styles.listContainer}
        ListEmptyComponent={
          <Animated.View entering={FadeInUp.delay(200).duration(600)} style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: textColor }]}>No transactions yet</Text>
            <Text style={[styles.emptySubtitle, { color: textColor + '60' }]}>
              Connect your bank account to see your transactions here
            </Text>
          </Animated.View>
        }
      />

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: tintColor }]}
        onPress={() => router.push('/transactions/new')}
      >
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>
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
    marginBottom: 24,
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
  listContainer: {
    paddingBottom: 20,
  },
  transactionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionLeft: {
    flex: 1,
    marginRight: 12,
  },
  merchant: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  category: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  note: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 18,
    fontWeight: '700',
  },
  currency: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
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
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
});
