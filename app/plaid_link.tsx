import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';
import { apiJson } from '../lib/api';

export default function PlaidLinkScreen() {
  const [loading, setLoading] = useState(true);
  const [linkToken, setLinkToken] = useState<string | null>(null);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const data = await apiJson<{ link_token?: string; linkToken?: string }>('/create_link_token', {
          method: 'POST',
          auth: true,
        });
        if (!mounted) return;
        setLinkToken(data.link_token || data.linkToken || null);
      } catch (e) {
        Alert.alert('Error', 'Could not create link token: ' + String(e));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!linkToken) return;

    // Try native Plaid Link first.
    try {
      // Dynamically require native module; will fail on web or if not installed.
      // @ts-ignore: optional native dependency
      const { PlaidLink } = require('react-native-plaid-link-sdk'); // eslint-disable-line @typescript-eslint/no-require-imports
      const userFlow = async (publicToken: string) => {
        try {
          const body = await apiJson<{ stored?: boolean }>('/exchange_public_token', {
            method: 'POST',
            auth: true,
            body: { public_token: publicToken },
          });
          Alert.alert('Linked', 'Bank linked successfully (server stored token: ' + String(body?.stored) + ')');
        } catch (e) {
          Alert.alert('Exchange error', String(e));
        }
      };

      const PlaidMount = () => (
        <PlaidLink
          tokenConfig={{ token: linkToken }}
          onSuccess={({ publicToken }: { publicToken: string }) => userFlow(publicToken)}
          onExit={({ error }: { error?: any }) => {
            if (error) Alert.alert('Plaid Exit', error.error_message || String(error));
          }}
        />
      );

      // Render into full screen by returning the component.
      // @ts-ignore
      global.__PLAID_INJECT = PlaidMount;
      return;
    } catch (err) {
      // Native SDK not available; fallback to web.
      console.warn('Plaid native not available', err);
      const url = `https://cdn.plaid.com/link/v2/stable/link.html?isWebview=true&token=${linkToken}`;
      WebBrowser.openBrowserAsync(url)
        .then(() => {
          Alert.alert('Plaid Link', 'Completed in browser. POST public_token to /exchange_public_token on your server.');
        })
        .catch(error => Alert.alert('Open failed', String(error)));
    }
  }, [linkToken]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor }]}>
        <ActivityIndicator color={tintColor} />
        <Text style={[styles.status, { color: textColor }]}>Preparing secure connection...</Text>
      </SafeAreaView>
    );
  }

  // If native Plaid Link mounted a component, render it.
  // @ts-ignore
  if (global.__PLAID_INJECT) {
    // @ts-ignore
    const Cmp = global.__PLAID_INJECT;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor }}>
        <Cmp />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.center, { backgroundColor }]}>
      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
        <Text style={[styles.title, { color: textColor }]}>Web fallback opened</Text>
        <Text style={[styles.copy, { color: textColor + '60' }]}>
          Plaid Link opened in your browser. Complete the flow there and return to the app.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  status: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  card: {
    width: '100%',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  copy: {
    fontSize: 15,
    lineHeight: 22,
  },
});
