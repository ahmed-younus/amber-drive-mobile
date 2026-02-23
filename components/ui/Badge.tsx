import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { StatusColors, Colors } from '@/constants/Colors';

interface BadgeProps {
  text: string;
  status?: string;
  color?: string;
  bgColor?: string;
  style?: ViewStyle;
  size?: 'sm' | 'md';
}

export function Badge({ text, status, color, bgColor, style, size = 'sm' }: BadgeProps) {
  const statusStyle = status ? StatusColors[status] : null;
  const bg = bgColor || statusStyle?.bg || '#f3f4f6';
  const textColor = color || statusStyle?.text || '#6b7280';

  return (
    <View style={[styles.badge, size === 'md' && styles.badgeMd, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, size === 'md' && styles.textMd, { color: textColor }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeMd: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
  textMd: {
    fontSize: 13,
  },
});
