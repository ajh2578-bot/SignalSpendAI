import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../../hooks/use-theme-color';
import { getCategoryTotals, getTransactions, initDB } from '../../lib/db';

export default function Insights() {
  const [insights, setInsights] = useState([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);
  const [loading, setLoading] = useState(true);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const incomeColor = useThemeColor({}, 'income');
  const expenseColor = useThemeColor({}, 'expense');

  useEffect(() => {
    let mounted = true;
    async function load() {
      await initDB();

      // Get category totals
      const categoryData = await getCategoryTotals();

      // Get transaction summary
      const transactions = await getTransactions(10000);
      const spent = transactions
        .filter(tx => tx.amount < 0)
        .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
      const income = transactions
        .filter(tx => tx.amount > 0)
        .reduce((sum, tx) => sum + tx.amount, 0);

      if (!mounted) return;
      setInsights(categoryData || []);
      setTotalSpent(spent);
      setTotalIncome(income);
      setLoading(false);
    }
    load();
    return () => { mounted = false; };
  }, []);

  const renderCategory = ({ item, index }) => (
    <Animated.View
      entering={FadeInUp.delay(index * 100).duration(500)}
      style={[styles.categoryCard, { backgroundColor: cardColor, borderColor }]}
    >
      <View style={styles.categoryLeft}>
        <Text style={[styles.categoryName, { color: textColor }]}>
          {item.category_id || 'Uncategorized'}
        </Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min((Math.abs(item.total) / Math.max(totalSpent, 1)) * 100, 100)}%`,
                backgroundColor: expenseColor
              }
            ]}
          />
        </View>
      </View>
      <Text style={[styles.categoryAmount, { color: expenseColor }]}>
        ${Math.abs(item.total).toFixed(2)}
      </Text>
    </Animated.View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: textColor }]}>Analyzing your spending...</Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>Financial Insights</Text>
        <Text style={[styles.subtitle, { color: textColor + '60' }]}>
          Understand your spending patterns
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(200).duration(600)} style={styles.summaryContainer}>
        <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.summaryLabel, { color: textColor + '60' }]}>Total Income</Text>
          <Text style={[styles.summaryAmount, { color: incomeColor }]}>
            ${totalIncome.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.summaryLabel, { color: textColor + '60' }]}>Total Spent</Text>
          <Text style={[styles.summaryAmount, { color: expenseColor }]}>
            ${totalSpent.toFixed(2)}
          </Text>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.categoriesSection}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>Spending by Category</Text>
        <FlatList
          data={insights}
          keyExtractor={(i) => i.category_id || Math.random().toString()}
          renderItem={renderCategory}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={insights.length === 0 ? styles.emptyContainer : styles.listContainer}
          ListEmptyComponent={
            <Animated.View entering={FadeInUp.delay(600).duration(600)} style={styles.emptyState}>
              <Text style={[styles.emptyTitle, { color: textColor }]}>No spending data yet</Text>
              <Text style={[styles.emptySubtitle, { color: textColor + '60' }]}>
                Add some transactions to see your spending insights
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
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '800',
  },
  categoriesSection: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  listContainer: {
    paddingBottom: 20,
  },
  categoryCard: {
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
  categoryLeft: {
    flex: 1,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  categoryAmount: {
    fontSize: 18,
    fontWeight: '700',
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