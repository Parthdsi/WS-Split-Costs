import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';
import { transactions, formatTransactionDate } from '../data/transactions';
import { Transaction } from '../types/receipt';
import { formatCurrency } from '../utils/calculations';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Transactions'>;
};

interface SplitHistoryEntry {
  id: string;
  date: string;
  restaurantName: string;
  total: number;
  people: string[];
  splits: { name: string; total: number }[];
}

const HISTORY_KEY = 'split_history';

export default function TransactionsScreen({ navigation }: Props) {
  const grouped = groupByDate(transactions);
  const [history, setHistory] = useState<SplitHistoryEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const loadHistory = async () => {
    try {
      const raw = await AsyncStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch (e) {
      console.error('Failed to load history:', e);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerLabel}>Cash</Text>
          <Text style={styles.balance}>$1,247.63</Text>
          <Text style={styles.balanceSub}>Available balance</Text>
        </View>

        <View style={styles.actionRow}>
          <ActionButton label="Send" icon="↑" />
          <ActionButton label="Request" icon="↓" />
          <ActionButton label="Convert" icon="⇄" />
        </View>

        {history.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>Recent Splits</Text>
            {history.slice(0, 5).map((entry) => (
              <View key={entry.id} style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <Text style={styles.historyName}>{entry.restaurantName}</Text>
                  <Text style={styles.historyTotal}>{formatCurrency(entry.total)}</Text>
                </View>
                <Text style={styles.historyPeople}>
                  {entry.splits.map((s) => `${s.name}: ${formatCurrency(s.total)}`).join('  ·  ')}
                </Text>
                <Text style={styles.historyDate}>
                  {new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.transactionsSection}>
          <Text style={styles.sectionTitle}>Transactions</Text>

          {grouped.map(({ label, items }) => (
            <View key={label} style={styles.dateGroup}>
              <Text style={styles.dateLabel}>{label}</Text>
              {items.map((txn) => (
                <TouchableOpacity
                  key={txn.id}
                  style={styles.txnRow}
                  onPress={() => navigation.navigate('TransactionDetail', { transaction: txn })}
                  activeOpacity={0.6}
                >
                  <View style={styles.txnIcon}>
                    <Text style={styles.txnIconText}>{txn.icon}</Text>
                  </View>
                  <View style={styles.txnInfo}>
                    <Text style={styles.txnMerchant} numberOfLines={1}>{txn.merchant}</Text>
                    <Text style={styles.txnCategory}>{txn.category}</Text>
                  </View>
                  <Text style={styles.txnAmount}>-{formatCurrency(txn.amount)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function ActionButton({ label, icon }: { label: string; icon: string }) {
  return (
    <View style={styles.actionBtn}>
      <View style={styles.actionIconCircle}>
        <Text style={styles.actionIcon}>{icon}</Text>
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </View>
  );
}

interface DateGroup {
  label: string;
  items: Transaction[];
}

function groupByDate(txns: Transaction[]): DateGroup[] {
  const map = new Map<string, Transaction[]>();
  for (const txn of txns) {
    const label = formatTransactionDate(txn.date);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(txn);
  }
  return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl + spacing.lg,
    paddingBottom: spacing.lg,
    alignItems: 'center',
  },
  headerLabel: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  balance: {
    fontSize: 44,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  balanceSub: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    marginHorizontal: spacing.lg,
  },
  actionBtn: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: {
    fontSize: 20,
    color: colors.textPrimary,
  },
  actionLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  historySection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  historyCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  historyName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  historyTotal: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.accent,
  },
  historyPeople: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  historyDate: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
  },
  transactionsSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  dateGroup: {
    marginBottom: spacing.md,
  },
  dateLabel: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  txnIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnIconText: {
    fontSize: 18,
  },
  txnInfo: {
    flex: 1,
  },
  txnMerchant: {
    fontSize: fontSize.md,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  txnCategory: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    marginTop: 2,
  },
  txnAmount: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
