import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../constants/designSystem';

export default function AppCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.sm,
    ...SHADOW,
  },
});
