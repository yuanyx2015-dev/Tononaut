import React from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { ScreenButtons, gold } from '../components/ScreenButtons';
import { LibraryTitle } from '../components/LibraryTitle';
import { Text, serif } from '../components/Type';
import { ink } from '../components/ui';
import { pieces, type Piece } from '../data/pieces';

export function Library({
  open,
  studio,
}: {
  open: (id: Piece) => void;
  studio: () => void;
}) {
  const { width, height, fontScale } = useWindowDimensions();
  const inset = width < 520 ? 16 : 28;
  const [measured, measure] = React.useState(0);
  const space = measured || Math.min(width, 1080) - 2 * inset;
  const minimum = (width < 520 ? 145 : 191) * Math.max(1, fontScale);
  const cols = Math.min(
    4,
    Math.max(1, Math.floor((space + 12) / (minimum + 12))),
  );
  const card = Math.floor((space + 12) / cols) - 12;
  const small = card < 194;
  return (
    <ScrollView
      style={{ backgroundColor: '#0b0b0f' }}
      contentContainerStyle={{
        padding: inset,
        width: '100%',
        maxWidth: 1080,
        alignSelf: 'center',
        paddingTop: height < 520 ? 10 : 18,
      }}
    >
      <View style={{ alignSelf: 'flex-end' }}>
        <ScreenButtons score onStudio={studio} onScore={() => {}} />
      </View>
      <View
        style={{
          alignSelf: 'center',
          width: '100%',
          maxWidth: height < 520 ? 310 : 404,
          marginTop: width > 660 ? -24 : 4,
          marginBottom: height < 520 ? 12 : 24,
        }}
      >
        <LibraryTitle />
      </View>
      <View
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        {(Object.keys(pieces) as Piece[]).map((id) => {
          const piece = pieces[id];
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={piece.title + ', ' + piece.composer}
              onPress={() => open(id)}
              style={({ pressed }) => ({
                width: card,
                maxWidth: '100%',
                paddingVertical: 16,
                paddingHorizontal: 8,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                backgroundColor: pressed ? '#302822' : '#17171c',
                borderWidth: 1,
                borderColor: pressed ? gold : '#2b2b30',
              })}
            >
              <Text
                style={{
                  fontFamily: serif,
                  fontSize: small ? 17 : 19,
                  color: ink,
                  textAlign: 'center',
                }}
              >
                {piece.title}
              </Text>
              <Text
                style={{
                  fontSize: small ? 12 : 13,
                  color: gold,
                  textAlign: 'center',
                }}
              >
                {piece.composer}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
