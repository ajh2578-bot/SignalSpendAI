import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'signalspend_user_id';

export async function getOrCreateUserId() {
  let id = await AsyncStorage.getItem(KEY);
  if (!id) {
    id = `user_${Date.now()}_${Math.floor(Math.random()*10000)}`;
    await AsyncStorage.setItem(KEY, id);
  }
  return id;
}

export async function getUserId() {
  return AsyncStorage.getItem(KEY);
}

export async function clearUserId() {
  await AsyncStorage.removeItem(KEY);
}

const TOKEN_KEY = 'signalspend_token';

export async function setToken(token: string) {
  return AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function clearToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
}
