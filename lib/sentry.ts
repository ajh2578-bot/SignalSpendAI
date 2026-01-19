import * as Sentry from '@sentry/react-native';
import { APP_ENV, IS_DEV, SENTRY_DSN } from './config';

let initialized = false;

export function initSentry() {
  if (initialized || !SENTRY_DSN) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: APP_ENV,
    enableInExpoDevelopment: false,
    debug: IS_DEV,
    tracesSampleRate: 0.1,
  });
  initialized = true;
}
