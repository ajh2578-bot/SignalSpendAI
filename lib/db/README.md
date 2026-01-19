# Local data store

This folder contains the local data helpers used by the app. The current implementation uses AsyncStorage JSON for a simple local-first experience. A SQLite migration stub lives in `lib/db/migrations` for future migration work.

Usage example:

```ts
import { initDB, getTransactions } from './index';

await initDB();
const txs = await getTransactions(100);
```

Notes:

- `resetData()` clears all local data (used by developer tools).
- `createAccount`, `createTransaction`, and `createCategory` write to local storage.
- `createBudget`, `getBudgets`, and `deleteBudget` manage monthly budgets stored locally.
