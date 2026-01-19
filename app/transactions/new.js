import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../../hooks/use-theme-color';
import { createTransaction, getAccounts, getCategories, initDB } from '../../lib/db';

export default function NewTransaction() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [accountId, setAccountId] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState('');

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;
    async function load() {
      await initDB();
      const [accs, cats] = await Promise.all([getAccounts(), getCategories()]);
      if (!mounted) return;
      setAccounts(accs || []);
      setCategories(cats || []);
      if (accs && accs[0]) setAccountId(accs[0].id);
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const submit = async () => {
    const amt = parseFloat(amount);
    if (!amt || !accountId) return Alert.alert('Amount and account required');
    try {
      await createTransaction({
        account_id: accountId,
        amount: amt,
        merchant,
        note,
        category_id: categoryName.trim() || null,
      });
      Alert.alert('Saved', 'Transaction added');
      router.replace('/transactions');
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>New Transaction</Text>
        <Text style={[styles.subtitle, { color: textColor + '60' }]}>Add a manual entry.</Text>
      </View>

      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
        <Text style={[styles.label, { color: textColor }]}>Amount</Text>
        <TextInput
          placeholder="0.00"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
          style={[styles.input, { color: textColor, borderColor }]}
          placeholderTextColor={textColor + '40'}
        />

        <Text style={[styles.label, { color: textColor }]}>Merchant</Text>
        <TextInput
          placeholder="Merchant name"
          value={merchant}
          onChangeText={setMerchant}
          style={[styles.input, { color: textColor, borderColor }]}
          placeholderTextColor={textColor + '40'}
        />

        <Text style={[styles.label, { color: textColor }]}>Note</Text>
        <TextInput
          placeholder="Optional note"
          value={note}
          onChangeText={setNote}
          style={[styles.input, { color: textColor, borderColor }]}
          placeholderTextColor={textColor + '40'}
        />

        <Text style={[styles.label, { color: textColor }]}>Category (optional)</Text>
        <TextInput
          placeholder="Uncategorized"
          value={categoryName}
          onChangeText={setCategoryName}
          style={[styles.input, { color: textColor, borderColor }]}
          placeholderTextColor={textColor + '40'}
        />
        {categories.length > 0 && (
          <View style={styles.chipRow}>
            {categories.map(category => {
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

        <Text style={[styles.label, { color: textColor }]}>Account</Text>
        {accounts.length === 0 ? (
          <Text style={[styles.emptyText, { color: textColor + '60' }]}>Create an account first.</Text>
        ) : (
          accounts.map(account => (
            <TouchableOpacity
              key={account.id}
              style={[
                styles.accountRow,
                { borderColor },
                accountId === account.id && { borderColor: tintColor, backgroundColor: tintColor + '15' },
              ]}
              onPress={() => setAccountId(account.id)}
            >
              <Text style={[styles.accountName, { color: textColor }]}>{account.name}</Text>
              <Text style={[styles.accountMeta, { color: textColor + '60' }]}>
                {account.type || 'Checking'} - {account.currency || 'USD'}
              </Text>
            </TouchableOpacity>
          ))
        )}

        <TouchableOpacity style={[styles.primaryButton, { backgroundColor: tintColor }]} onPress={submit}>
          <Text style={styles.primaryButtonText}>Save Transaction</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  header: { marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 16, fontWeight: '500' },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  label: { fontSize: 14, fontWeight: '600', marginTop: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginTop: 6 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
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
  emptyText: { marginTop: 8, marginBottom: 6 },
  accountRow: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 8 },
  accountName: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  accountMeta: { fontSize: 13, fontWeight: '500' },
  primaryButton: { marginTop: 16, padding: 12, borderRadius: 10, alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
