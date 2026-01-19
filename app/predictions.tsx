import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';
import { forecastSpend } from '../lib/analytics/forecast';

export default function Predictions() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;
    async function load() {
      const res = await forecastSpend(30);
      if (!mounted) return;
      setData(res);
      setLoading(false);
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <View style={styles.loading}>
          <ActivityIndicator color={tintColor} />
          <Text style={[styles.loadingText, { color: textColor }]}>Building your forecast...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>30-Day Forecast</Text>
        <Text style={[styles.subtitle, { color: textColor + '60' }]}>
          Based on recent spending patterns.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
        <View style={styles.metricRow}>
          <Text style={[styles.metricLabel, { color: textColor + '60' }]}>Daily average spend</Text>
          <Text style={[styles.metricValue, { color: textColor }]}>
            ${Number(data.dailyAvg).toFixed(2)}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={[styles.metricLabel, { color: textColor + '60' }]}>Predicted 30-day spend</Text>
          <Text style={[styles.metricValue, { color: textColor }]}>
            ${Number(data.predictedTotal).toFixed(2)}
          </Text>
        </View>
        <Text style={[styles.note, { color: textColor + '60' }]}>
          This is a simple estimate based on recent history. Tune it with budgets and recurring
          expenses as you add more data.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  header: { marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 16, fontWeight: '500' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 16, fontWeight: '600' },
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
  metricRow: { marginBottom: 14 },
  metricLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  metricValue: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  note: { marginTop: 10, fontSize: 14, lineHeight: 20 },
});
