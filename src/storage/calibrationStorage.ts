import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Dictionary } from '../types/synesthesia';
const key = 'aftertone:v1';
export interface CalibrationStorage {
  load(): Promise<Dictionary>;
  commit(samples: Dictionary): Promise<void>;
}
export const calibrationStorage: CalibrationStorage = {
  async load() {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? {} : JSON.parse(raw);
  },
  async commit(samples) {
    if (Object.keys(samples).length)
      await AsyncStorage.setItem(key, JSON.stringify(samples));
    else await AsyncStorage.removeItem(key);
  },
};

export type Passage = { piece: string; notes: string; perception: string };
export const passageStorage = {
  async load(): Promise<Passage[]> {
    return JSON.parse(
      (await AsyncStorage.getItem('aftertone:passages')) ?? '[]',
    );
  },
  async commit(rows: Passage[]) {
    await AsyncStorage.setItem('aftertone:passages', JSON.stringify(rows));
  },
};
