import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';
import { SUPPORT_EMAIL, SUPPORT_URL } from '../lib/config';

export default function Support() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  const openEmail = () => {
    const subject = encodeURIComponent('SignalSpend Support');
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${subject}`;
    Linking.openURL(mailto);
  };

  const openSupportSite = () => {
    if (!SUPPORT_URL) return;
    Linking.openURL(SUPPORT_URL);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: textColor }]}>Support</Text>
      </View>

      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
        <Text style={[styles.cardTitle, { color: textColor }]}>Need help?</Text>
        <Text style={[styles.cardBody, { color: textColor + '60' }]}>
          Reach out any time and we will help you resolve account, billing, or sync issues.
        </Text>

        <TouchableOpacity style={[styles.actionButton, { backgroundColor: tintColor }]} onPress={openEmail}>
          <Ionicons name="mail-outline" size={18} color="#fff" />
          <Text style={styles.actionText}>Email support</Text>
        </TouchableOpacity>

        {SUPPORT_URL ? (
          <TouchableOpacity style={[styles.actionButton, styles.actionOutline, { borderColor: tintColor }]} onPress={openSupportSite}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={tintColor} />
            <Text style={[styles.actionOutlineText, { color: tintColor }]}>Visit help center</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
        <Text style={[styles.cardTitle, { color: textColor }]}>Live agent (coming soon)</Text>
        <Text style={[styles.cardBody, { color: textColor + '60' }]}>
          We are adding a personalized support agent powered by ElevenLabs. Stay tuned.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 8 },
  backButton: { padding: 4 },
  title: { fontSize: 24, fontWeight: '800' },
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  cardBody: { fontSize: 14, lineHeight: 20, marginBottom: 12 },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  actionOutline: { marginTop: 10, borderWidth: 1, backgroundColor: 'transparent' },
  actionOutlineText: { fontSize: 16, fontWeight: '600' },
});
