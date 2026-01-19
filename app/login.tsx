import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';
import { apiJson } from '../lib/api';
import { setToken } from '../lib/utils/user';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  const submit = async (mode: 'login' | 'register') => {
    if (!email.trim() || !password) {
      Alert.alert('Missing info', 'Enter an email and password to continue.');
      return;
    }
    try {
      setLoading(true);
      const data = await apiJson<{ token?: string }>(`/auth/${mode}`, {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      if (!data?.token) {
        Alert.alert('Authentication failed', 'No token returned from the server.');
        return;
      }
      await setToken(data.token);
      Alert.alert('Success', mode === 'login' ? 'Logged in' : 'Account created');
      router.replace('/');
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Welcome back</Text>
          <Text style={[styles.subtitle, { color: textColor + '60' }]}>
            Sign in to sync your data or create a new account.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.label, { color: textColor }]}>Email</Text>
          <TextInput
            placeholder="you@company.com"
            placeholderTextColor={textColor + '40'}
            value={email}
            onChangeText={setEmail}
            style={[styles.input, { color: textColor, borderColor }]}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Text style={[styles.label, { color: textColor }]}>Password</Text>
          <TextInput
            placeholder="********"
            placeholderTextColor={textColor + '40'}
            value={password}
            onChangeText={setPassword}
            style={[styles.input, { color: textColor, borderColor }]}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: tintColor }, loading && styles.buttonDisabled]}
            onPress={() => submit('login')}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: tintColor }]}
            onPress={() => submit('register')}
            disabled={loading}
          >
            <Text style={[styles.secondaryButtonText, { color: tintColor }]}>Register</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  header: { marginBottom: 24 },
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
  label: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginTop: 8 },
  primaryButton: { marginTop: 16, padding: 12, borderRadius: 10, alignItems: 'center' },
  secondaryButton: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondaryButtonText: { fontWeight: '700', fontSize: 16 },
  buttonDisabled: { opacity: 0.7 },
});
