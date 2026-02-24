import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';
import { calculateSplits, formatCurrency } from '../utils/calculations';
import { PersonSummary } from '../types/receipt';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Summary'>;
  route: RouteProp<RootStackParamList, 'Summary'>;
};

export default function SummaryScreen({ navigation, route }: Props) {
  const { receipt, people } = route.params;

  const splits = useMemo(
    () => calculateSplits(receipt.items, people, receipt.subtotal, receipt.tax, receipt.tip),
    [receipt, people]
  );

  const grandTotal = splits.reduce((sum, s) => sum + s.total, 0);

  const requestViaWealthsimple = (summary: PersonSummary) => {
    const amount = summary.total.toFixed(2);
    const note = encodeURIComponent(
      `Split from ${receipt.restaurantName}`
    );
    const url = `https://wealthsimple.com/app/send?amount=${amount}&note=${note}`;

    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open Wealthsimple. Make sure the app is installed.');
    });
  };

  const renderPersonCard = (summary: PersonSummary) => {
    if (summary.total === 0) return null;

    return (
      <View
        key={summary.person.id}
        style={[styles.personCard, { borderLeftColor: summary.person.color }]}
      >
        <View style={styles.personHeader}>
          <View style={styles.personNameRow}>
            <View style={[styles.personDot, { backgroundColor: summary.person.color }]} />
            <Text style={styles.personName}>{summary.person.name}</Text>
          </View>
          <Text style={[styles.personTotal, { color: summary.person.color }]}>
            {formatCurrency(summary.total)}
          </Text>
        </View>

        <View style={styles.itemsList}>
          {summary.items.map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.itemShare}>{formatCurrency(item.share)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.breakdownRow}>
          <View style={styles.breakdownItem}>
            <Text style={styles.breakdownLabel}>Items</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(summary.itemsSubtotal)}</Text>
          </View>
          <View style={styles.breakdownItem}>
            <Text style={styles.breakdownLabel}>Tax</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(summary.taxShare)}</Text>
          </View>
          <View style={styles.breakdownItem}>
            <Text style={styles.breakdownLabel}>Tip</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(summary.tipShare)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.wsButton}
          onPress={() => requestViaWealthsimple(summary)}
        >
          <Text style={styles.wsButtonText}>Request via Wealthsimple</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Split Summary</Text>
        <Text style={styles.restaurantName}>{receipt.restaurantName}</Text>

        <View style={styles.grandTotalCard}>
          <Text style={styles.grandTotalLabel}>Total Split</Text>
          <Text style={styles.grandTotalValue}>{formatCurrency(grandTotal)}</Text>
          <Text style={styles.grandTotalSub}>
            among {splits.filter((s) => s.total > 0).length} people
          </Text>
        </View>

        {splits.map(renderPersonCard)}

        <TouchableOpacity
          style={styles.startOverBtn}
          onPress={() => navigation.popToTop()}
        >
          <Text style={styles.startOverText}>Split Another Receipt</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  restaurantName: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  grandTotalCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  grandTotalLabel: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  grandTotalValue: {
    fontSize: fontSize.hero,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  grandTotalSub: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  personCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
  },
  personHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  personNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  personDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  personName: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  personTotal: {
    fontSize: fontSize.xl,
    fontWeight: '700',
  },
  itemsList: {
    marginBottom: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  itemName: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    flex: 1,
    marginRight: spacing.md,
  },
  itemShare: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  breakdownRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginBottom: spacing.md,
  },
  breakdownItem: {
    flex: 1,
    alignItems: 'center',
  },
  breakdownLabel: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  breakdownValue: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  wsButton: {
    backgroundColor: colors.successDim,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.success,
  },
  wsButtonText: {
    color: colors.success,
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  startOverBtn: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  startOverText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
});
