import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing } from '../../theme';

const ValvesScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Válvulas</Text>
      <Text style={styles.subtitle}>Gestión de válvulas</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  title: {
    ...Typography.displayMedium,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
  },
});

export default ValvesScreen;