import React from 'react';
import { Platform, Text as NativeText, type TextProps } from 'react-native';

export const serif = Platform.select({
  web: 'Georgia, "Times New Roman", serif',
  ios: 'Georgia',
  default: 'serif',
});
const face = Platform.select({
  web: '"Avenir Next", "Trebuchet MS", "Segoe UI", sans-serif',
  ios: 'Avenir Next',
  default: 'sans-serif-medium',
});
export function Text({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[{ fontFamily: face }, style]} />;
}
