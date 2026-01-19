declare module 'expo-sqlite' {
  export function openDatabase(name: string): any;
  export type SQLResultSet = any;
  export type SQLTransaction = any;
  export default { openDatabase };
}
