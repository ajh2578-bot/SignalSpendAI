# Play Store release checklist

## App identifiers

- Android package: `com.inkedai.signalspend`
- Version code: update `app.json` before each release

## Required assets

- App icon: 512x512 PNG
- Feature graphic: 1024x500 PNG
- Phone screenshots: at least 2 (1080x1920 recommended)

## Listing copy (draft)

Title: SignalSpend

Short description (max 80 chars):
Personalized budgets and spending insights to reach financial goals.

Full description:
SignalSpend helps you reach your financial goals through awareness and tailored recommendations. Track spending by category, set monthly budgets, and see insights based on your income and history. SignalSpend keeps your data local and gives you control over how and when you sync.

Key features:
- Smart budgets with progress tracking
- Category spending insights and forecasts
- Local-first storage with optional secure sync
- Manual transactions with category tagging
- Personalized recommendations that adapt to your habits

## Privacy and data safety

- Privacy policy URL is required in the Play Console.
- Declare data handling accurately in the Data Safety section.
- If you enable analytics or crash reporting, disclose it.

## Build and submit

1. Configure production env vars in `eas.json`.
2. Run `eas build -p android --profile production`.
3. Upload the resulting AAB in the Play Console.

## Notes

- Update `EXPO_PUBLIC_API_URL` to a live HTTPS endpoint before release.
- Use a real support email and URL in production.
- Set `EXPO_PUBLIC_SENTRY_DSN` if you want crash reporting enabled.
