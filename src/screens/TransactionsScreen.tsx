import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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

  const clearHistory = async () => {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      setHistory([]);
    } catch (e) {
      console.error('Failed to clear history:', e);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeTop}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.accountSelector} activeOpacity={0.6}>
            <Text style={styles.accountLabel}>Cash</Text>
            <Text style={styles.accountChevron}>⌄</Text>
          </TouchableOpacity>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.6}>
              <Text style={styles.headerIconText}>•••</Text>
            </TouchableOpacity>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>P</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance */}
        <View style={styles.balanceSection}>
          <Text style={styles.balance}>$1,247.63</Text>
          <Text style={styles.balanceSub}>Available to spend</Text>
        </View>

        {/* Quick actions */}
        <View style={styles.actionsRow}>
          <QuickAction icon="+" label="Add Money" />
          <QuickAction icon="↑" label="Send" />
          <QuickAction icon="↓" label="Request" />
          <QuickAction icon="···" label="More" />
        </View>

        {/* Interest promo */}
        <View style={styles.promoCard}>
          <View style={styles.promoContent}>
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>CASH INTEREST</Text>
            </View>
            <Text style={styles.promoRate}>Earn 3.75%</Text>
            <Text style={styles.promoSub}>On your entire Cash balance</Text>
          </View>
          <Ionicons name="trending-up-outline" size={40} color={colors.accent} style={styles.promoIcon} />
        </View>

        {/* Recent splits */}
        {history.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>RECENT SPLITS</Text>
              <TouchableOpacity onPress={clearHistory} activeOpacity={0.6}>
                <Text style={styles.clearBtn}>Clear</Text>
              </TouchableOpacity>
            </View>
            {history.slice(0, 3).map((entry) => (
              <View key={entry.id} style={styles.splitRow}>
                <View style={styles.splitIcon}>
                  <Text style={styles.splitIconText}>÷</Text>
                </View>
                <View style={styles.splitInfo}>
                  <Text style={styles.splitName}>{entry.restaurantName}</Text>
                  <Text style={styles.splitPeople} numberOfLines={1}>
                    {entry.splits.map((s) => s.name).join(' · ')}
                  </Text>
                </View>
                <Text style={styles.splitAmount}>{formatCurrency(entry.total)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ACTIVITY</Text>
          {grouped.map(({ label, items }) => (
            <View key={label} style={styles.dateGroup}>
              <Text style={styles.dateLabel}>{label}</Text>
              {items.map((txn, idx) => (
                <TouchableOpacity
                  key={txn.id}
                  style={[styles.txnRow, idx < items.length - 1 && styles.txnRowDivider]}
                  onPress={() => navigation.navigate('TransactionDetail', { transaction: txn })}
                  activeOpacity={0.5}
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

      {/* Bottom tab bar */}
      <SafeAreaView style={styles.tabBarContainer}>
        <View style={styles.tabBar}>
          <TabItem icon="time-outline" label="Activity" />
          <TabItem icon="wallet-outline" label="Cash" active />
          <TabItem icon="card-outline" label="Cards" />
          <TabItem icon="person-outline" label="Profile" />
        </View>
      </SafeAreaView>
    </View>
  );
}

function QuickAction({ icon, label }: { icon: string; label: string }) {
  return (
    <TouchableOpacity style={styles.quickAction} activeOpacity={0.7}>
      <View style={styles.quickActionCircle}>
        <Text style={styles.quickActionIcon}>{icon}</Text>
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function TabItem({ icon, label, active }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; active?: boolean }) {
  return (
    <View style={styles.tabItem}>
      <Ionicons
        name={active ? (icon.replace('-outline', '') as React.ComponentProps<typeof Ionicons>['name']) : icon}
        size={24}
        color={active ? colors.accent : colors.textTertiary}
      />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </View>
  );
}

interface DateGroup { label: string; items: Transaction[]; }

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
  safeTop: {
    backgroundColor: colors.background,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  accountSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  accountLabel: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  accountChevron: {
    fontSize: 18,
    color: colors.textSecondary,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconText: {
    fontSize: 16,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  scrollContent: {
    paddingBottom: spacing.xl,
  },

  // Balance
  balanceSection: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  balance: {
    fontSize: 52,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -2,
  },
  balanceSub: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },

  // Quick actions
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  quickAction: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  quickActionCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionIcon: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickActionLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // Promo card
  promoCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    backgroundColor: '#F0FAF5',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(45,198,114,0.15)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  promoContent: {
    flex: 1,
  },
  promoIcon: {
    marginLeft: spacing.md,
    opacity: 0.85,
  },
  promoBadge: {
    backgroundColor: colors.accentDim,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs,
  },
  promoBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: 0.5,
  },
  promoRate: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  promoSub: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Sections
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 0.8,
  },
  clearBtn: {
    fontSize: fontSize.sm,
    color: colors.accent,
    fontWeight: '600',
  },

  // Split history
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  splitIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitIconText: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.accent,
  },
  splitInfo: {
    flex: 1,
  },
  splitName: {
    fontSize: fontSize.md,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  splitPeople: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    marginTop: 2,
  },
  splitAmount: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },

  // Transactions
  dateGroup: {
    marginBottom: spacing.lg,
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
  txnRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  txnIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnIconText: {
    fontSize: 20,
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
    fontWeight: '500',
    color: colors.textPrimary,
  },

  // Bottom tab bar
  tabBarContainer: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabBar: {
    flexDirection: 'row',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: spacing.sm,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  tabLabelActive: {
    color: colors.accent,
    fontWeight: '600',
  },
});
