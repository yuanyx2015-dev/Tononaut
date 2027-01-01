import React from 'react';
import { View, Pressable } from 'react-native';
import { Text } from './Type';
import { s, ink } from './ui';
export const gold = '#f1cd98';
export function Button({
  label,
  onPress,
  active = false,
  access = label,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  access?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={access}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: active ? '#392f28' : '#222228',
        borderColor: active ? '#9b7954' : '#38383e',
        borderWidth: 1,
        paddingHorizontal: label.length === 1 ? 10 : 11,
        height: 36,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.65 : 1,
      })}
    >
      <Text
        style={{ fontWeight: '600', color: active ? gold : ink, fontSize: 13 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ScreenButtons({
  studio = false,
  score = false,
  onScore,
  onStudio,
}: {
  studio?: boolean;
  score?: boolean;
  onScore: () => void;
  onStudio: () => void;
}) {
  return (
    <View style={[s.row, { gap: 6 }]}>
      <Button label="Studio" active={studio} onPress={onStudio} />
      <Button label="Score" active={score} onPress={onScore} />
    </View>
  );
}
