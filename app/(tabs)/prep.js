import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../../hooks/use-theme-color';
import { buildSpendSummary, runBudgetAlerts } from '../../lib/budget-alerts';
import { createBudget, deleteBudget, getBudgets, getCategories, getTransactions, initDB, updateBudget } from '../../lib/db';

function formatMonthLabel(timestamp = Date.now()) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export default function Budgets() {
  const [loading, setLoading] = useState(true);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [amount, setAmount] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [spendByCategory, setSpendByCategory] = useState({});
  const [totalSpent, setTotalSpent] = useState(0);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');
  const successColor = useThemeColor({}, 'income');
  const dangerColor = useThemeColor({}, 'expense');

  const monthLabel = useMemo(() => formatMonthLabel(), []);

  const isEditing = editingId !== null;

  const refreshBudgets = async () => {
    const list = await getBudgets();
    setBudgets(list || []);
    const alerts = await runBudgetAlerts({
      budgets: list || [],
      spendByCategory,
      totalSpent,
    });
    alerts.forEach((alert) => Alert.alert(alert.title, alert.message));
  };

  const loadData = async () => {
    await initDB();
    const [budgetRows, categoryRows, transactions] = await Promise.all([
      getBudgets(),
      getCategories(),
      getTransactions(5000),
    ]);

    const summary = buildSpendSummary(transactions || []);
    const spendMap = summary.spendByCategory;
    const spentTotal = summary.totalSpent;

    const budgetList = budgetRows || [];
    setBudgets(budgetList);
    setCategories(categoryRows || []);
    setSpendByCategory(spendMap);
    setTotalSpent(spentTotal);
    const alerts = await runBudgetAlerts({
      budgets: budgetList,
      spendByCategory: spendMap,
      totalSpent: spentTotal,
    });
    alerts.forEach((alert) => Alert.alert(alert.title, alert.message));
    setLoading(false);
  };

  useEffect(() => {
    let mounted = true;
    async function load() {
      await loadData();
      if (!mounted) return;
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const addBudget = async () => {
    const value = parseFloat(amount);
    if (!value || value <= 0) {
      Alert.alert('Budget amount required', 'Enter a positive dollar amount.');
      return;
    }
    try {
      if (isEditing) {
        await updateBudget({
          id: editingId,
          amount: value,
          category_id: categoryName.trim() || null,
          period: 'monthly',
        });
        Alert.alert('Budget updated', 'Your changes have been saved.');
      } else {
        await createBudget({
          amount: value,
          category_id: categoryName.trim() || null,
          period: 'monthly',
        });
        Alert.alert('Budget saved', 'Your monthly budget is ready.');
      }
      setAmount('');
      setCategoryName('');
      setEditingId(null);
      await refreshBudgets();
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setAmount('');
    setCategoryName('');
  };

  const startEdit = (budget) => {
    setEditingId(budget.id);
    setAmount(String(budget.amount || ''));
    setCategoryName(budget.category_id || '');
  };

  const confirmDelete = (budgetId) => {
    Alert.alert('Delete budget', 'Remove this budget?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(budgetId);
          await refreshBudgets();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: textColor }]}>Loading budgets...</Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Budgets</Text>
          <Text style={[styles.subtitle, { color: textColor + '60' }]}>
            Track spending goals for {monthLabel}.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(150).duration(600)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {isEditing ? 'Edit Budget' : 'Create Budget'}
          </Text>
          <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.label, { color: textColor }]}>Monthly limit</Text>
            <TextInput
              placeholder="0.00"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              style={[styles.input, { color: textColor, borderColor }]}
              placeholderTextColor={textColor + '40'}
            />
            <Text style={[styles.label, { color: textColor }]}>Category (optional)</Text>
            <TextInput
              placeholder="All spending"
              value={categoryName}
              onChangeText={setCategoryName}
              style={[styles.input, { color: textColor, borderColor }]}
              placeholderTextColor={textColor + '40'}
            />
            {categories.length > 0 && (
              <View style={styles.chipRow}>
                {categories.map((category) => {
                  const selected = categoryName === category.name;
                  return (
                    <TouchableOpacity
                      key={category.id}
                      style={[
                        styles.chip,
                        { borderColor },
                        selected && { borderColor: tintColor, backgroundColor: tintColor + '15' },
                      ]}
                      onPress={() => setCategoryName(category.name)}
                    >
                      <Text style={[styles.chipText, { color: textColor }]}>{category.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={addBudget}>
              <Ionicons name={isEditing ? 'checkmark-circle' : 'add-circle'} size={20} color="white" />
              <Text style={styles.buttonText}>{isEditing ? 'Update Budget' : 'Save Budget'}</Text>
            </TouchableOpacity>
            {isEditing && (
              <TouchableOpacity style={[styles.button, styles.buttonOutline, { borderColor: tintColor }]} onPress={cancelEdit}>
                <Text style={[styles.buttonOutlineText, { color: tintColor }]}>Cancel Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(300).duration(600)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Active Budgets</Text>
          {budgets.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: cardColor, borderColor }]}>
              <Text style={[styles.emptyTitle, { color: textColor }]}>No budgets yet</Text>
              <Text style={[styles.emptySubtitle, { color: textColor + '60' }]}>
                Add a budget to start tracking monthly progress.
              </Text>
            </View>
          ) : (
            budgets.map((budget, index) => {
              const categoryLabel = budget.category_id || 'All spending';
              const spent = budget.category_id
                ? spendByCategory[budget.category_id] || 0
                : totalSpent;
              const limit = Number(budget.amount || 0);
              const percent = limit > 0 ? Math.min(spent / limit, 1) : 0;
              const remaining = limit - spent;
              const statusColor = remaining >= 0 ? successColor : dangerColor;

              return (
                <Animated.View
                  key={budget.id}
                  entering={FadeInUp.delay(index * 80).duration(400)}
                  style={[styles.card, { backgroundColor: cardColor, borderColor }]}
                >
                  <View style={styles.budgetHeader}>
                    <View>
                      <Text style={[styles.budgetTitle, { color: textColor }]}>{categoryLabel}</Text>
                      <Text style={[styles.budgetMeta, { color: textColor + '60' }]}>
                        ${spent.toFixed(2)} of ${limit.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.iconButton} onPress={() => startEdit(budget)}>
                        <Ionicons name="create-outline" size={18} color={textColor + '60'} />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.iconButton} onPress={() => confirmDelete(budget.id)}>
                        <Ionicons name="trash-outline" size={18} color={textColor + '60'} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
                    <View style={[styles.progressFill, { width: `${Math.round(percent * 100)}%`, backgroundColor: statusColor }]} />
                  </View>
                  <Text style={[styles.remaining, { color: statusColor }]}>
                    {remaining >= 0 ? `$${remaining.toFixed(2)} remaining` : `$${Math.abs(remaining).toFixed(2)} over budget`}
                  </Text>
                </Animated.View>
              );
            })
          )}
        </Animated.View>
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
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  buttonOutline: {
    marginTop: 10,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonOutlineText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  budgetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  budgetMeta: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  iconButton: {
    padding: 6,
  },
  progressBar: {
    height: 6,
    borderRadius: 4,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  remaining: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '600',
  },
});
