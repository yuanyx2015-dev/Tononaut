import React, { useState, useEffect } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Studio } from './src/screens/Studio';
import { calibrationStorage } from './src/storage/calibrationStorage';
import type { Dictionary } from './src/types/synesthesia';

import type { Piece } from './src/data/pieces';
import { Library } from './src/screens/Library';
import { Player } from './src/nocturne/Player';
export default function App() {
  const bookmarks = React.useRef<Record<Piece, { current: number }>>({
    chopin: { current: 0 },
    debussy: { current: 0 },
  });
  const [screen, open] = useState<'library' | 'studio' | Piece>('library');
  const library = () => open('library');
  const studio = () => open('studio');
  const [db, setDb] = useState<Dictionary>({});
  useEffect(() => {
    calibrationStorage
      .load()
      .then(setDb)
      .catch(() => console.warn('Saved colors unavailable'));
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#08080b' }}>
        {screen === 'library' ? (
          <Library open={open} studio={studio} />
        ) : screen === 'studio' ? (
          <Studio db={db} open={library} />
        ) : (
          <Player
            piece={screen}
            bookmark={bookmarks.current[screen]}
            db={db}
            exit={studio}
            library={library}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
