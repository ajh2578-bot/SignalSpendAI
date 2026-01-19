import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';

const ONBOARDING_KEY = 'signalspend_onboarded';

export default function Onboarding() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>Welcome to SignalSpend</Text>
        <Text style={[styles.subtitle, { color: textColor + '60' }]}>
          Reach your financial goals through awareness and tailored guidance.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
        <View style={styles.row}>
          <Ionicons name="analytics-outline" size={26} color={tintColor} />
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: textColor }]}>Understand your habits</Text>
            <Text style={[styles.rowBody, { color: textColor + '60' }]}>
              SignalSpend turns your spending history into clear monthly insights.
            </Text>
          </View>
        </View>
        <View style={styles.row}>
          <Ionicons name="target-outline" size={26} color={tintColor} />
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: textColor }]}>Set smart budgets</Text>
            <Text style={[styles.rowBody, { color: textColor + '60' }]}>
              Stay on track with category budgets and timely alerts.
            </Text>
          </View>
        </View>
        <View style={styles.row}>
          <Ionicons name="sparkles-outline" size={26} color={tintColor} />
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: textColor }]}>Personalized guidance</Text>
            <Text style={[styles.rowBody, { color: textColor + '60' }]}>
              Recommendations evolve as your income and spending change.
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={finish}>
        <Text style={styles.buttonText}>Get Started</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  header: { marginBottom: 24 },
  title: { fontSize: 30, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, fontWeight: '500', lineHeight: 22 },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    gap: 16,
  },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  rowBody: { fontSize: 14, lineHeight: 20 },
  button: { marginTop: 24, padding: 14, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
