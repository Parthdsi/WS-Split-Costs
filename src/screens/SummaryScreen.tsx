import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  TextInput,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const HISTORY_KEY = 'split_history';

export default function SummaryScreen({ navigation, route }: Props) {
  const { receipt, people, sessionId } = route.params;
  const [tip, setTip] = useState(receipt.tip);
  const [editingTip, setEditingTip] = useState(false);
  const [tipInput, setTipInput] = useState(String(receipt.tip));

  const splits = useMemo(
    () => calculateSplits(receipt.items, people, receipt.subtotal, receipt.tax, tip),
    [receipt, people, tip]
  );

  const grandTotal = splits.reduce((sum, s) => sum + s.total, 0);
  const activeSplits = splits.filter((s) => s.total > 0);

  const selfWords = ['me', 'myself', 'i', 'mine', 'my', 'self', 'user', 'the user', 'i (user)'];
  const isSelf = (name: string) =>
    selfWords.includes(name.toLowerCase().trim());

  useEffect(() => {
    saveToHistory();
  }, []);

  const saveToHistory = async () => {
    try {
      const raw = await AsyncStorage.getItem(HISTORY_KEY);
      const history = raw ? JSON.parse(raw) : [];
      const entry = {
        id: sessionId,
        date: new Date().toISOString(),
        restaurantName: receipt.restaurantName,
        total: receipt.total,
        people: people.map((p) => p.name),
        splits: splits.map((s) => ({ name: s.person.name, total: s.total })),
      };
      // Replace existing entry with same sessionId, or prepend new one
      const existingIndex = history.findIndex((h: any) => h.id === sessionId);
      if (existingIndex >= 0) {
        history[existingIndex] = entry;
      } else {
        history.unshift(entry);
        if (history.length > 20) history.pop();
      }
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save history:', e);
    }
  };

  const saveTip = () => {
    const val = parseFloat(tipInput) || 0;
    setTip(val);
    setEditingTip(false);
  };

  const requestViaWealthsimple = (summary: PersonSummary) => {
    const amount = summary.total.toFixed(2);
    const note = encodeURIComponent(`Split from ${receipt.restaurantName}`);
    const url = `https://wealthsimple.com/app/send?amount=${amount}&note=${note}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open Wealthsimple. Make sure the app is installed.');
    });
  };

  const renderPersonCard = (summary: PersonSummary) => {
    if (summary.total === 0) return null;
    const self = isSelf(summary.person.name);

    return (
      <View key={summary.person.id} style={styles.personCard}>
        <View style={styles.personCardInner}>
          {/* Name + total */}
          <View style={styles.personHeader}>
            <View style={styles.personNameRow}>
              <View style={styles.personAvatar}>
                <Text style={styles.personAvatarText}>
                  {self ? 'Y' : summary.person.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={styles.personName}>{self ? 'You' : summary.person.name}</Text>
              </View>
            </View>
            <Text style={styles.personTotal}>
              {formatCurrency(summary.total)}
            </Text>
          </View>

          {/* Items */}
          <View style={styles.itemsList}>
            {summary.items.map((item, idx) => (
              <View key={idx} style={styles.itemRow}>
                <Text style={styles.itemDot}>·</Text>
                <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.itemShare}>{formatCurrency(item.share)}</Text>
              </View>
            ))}
          </View>

          {/* Tax / Tip breakdown */}
          <View style={styles.breakdownRow}>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Subtotal</Text>
              <Text style={styles.breakdownValue}>{formatCurrency(summary.itemsSubtotal)}</Text>
            </View>
            <View style={styles.breakdownDivider} />
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Tax</Text>
              <Text style={styles.breakdownValue}>{formatCurrency(summary.taxShare)}</Text>
            </View>
            <View style={styles.breakdownDivider} />
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Tip</Text>
              <Text style={styles.breakdownValue}>{formatCurrency(summary.tipShare)}</Text>
            </View>
          </View>

          {/* Action */}
          {self ? (
            <View style={styles.selfBadge}>
              <Ionicons name="checkmark-circle" size={15} color={colors.accent} />
              <Text style={styles.selfBadgeText}>Your split</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.wsButton}
              onPress={() => requestViaWealthsimple(summary)}
              activeOpacity={0.8}
            >
              <Text style={styles.wsButtonText}>Request via Wealthsimple</Text>
              <Ionicons name="arrow-forward" size={15} color={colors.success} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Hero total */}
        <View style={styles.heroSection}>
          <Text style={styles.heroRestaurant}>{receipt.restaurantName}</Text>
          <Text style={styles.heroTotal}>{formatCurrency(grandTotal)}</Text>
          <Text style={styles.heroSub}>split among {activeSplits.length} {activeSplits.length === 1 ? 'person' : 'people'}</Text>

          {/* Tip editor */}
          <TouchableOpacity
            style={styles.tipPill}
            onPress={() => { setEditingTip(true); setTipInput(String(tip)); }}
            activeOpacity={0.7}
          >
            {editingTip ? (
              <View style={styles.tipEditRow}>
                <Text style={styles.tipEditLabel}>Tip  $</Text>
                <TextInput
                  style={styles.tipInput}
                  value={tipInput}
                  onChangeText={setTipInput}
                  keyboardType="decimal-pad"
                  autoFocus
                  onBlur={saveTip}
                  onSubmitEditing={saveTip}
                  returnKeyType="done"
                  selectTextOnFocus
                />
              </View>
            ) : (
              <View style={styles.tipPillInner}>
                <Ionicons name="pencil-outline" size={12} color={colors.accent} />
                <Text style={styles.tipPillText}>Tip · {formatCurrency(tip)}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Receipt totals row */}
        <View style={styles.totalsRow}>
          <View style={styles.totalItem}>
            <Text style={styles.totalItemLabel}>Subtotal</Text>
            <Text style={styles.totalItemValue}>{formatCurrency(receipt.subtotal)}</Text>
          </View>
          <View style={styles.totalItemDivider} />
          <View style={styles.totalItem}>
            <Text style={styles.totalItemLabel}>Tax</Text>
            <Text style={styles.totalItemValue}>{formatCurrency(receipt.tax)}</Text>
          </View>
          <View style={styles.totalItemDivider} />
          <View style={styles.totalItem}>
            <Text style={styles.totalItemLabel}>Tip</Text>
            <Text style={styles.totalItemValue}>{formatCurrency(tip)}</Text>
          </View>
        </View>

        {/* Person cards */}
        <Text style={styles.sectionLabel}>BREAKDOWN</Text>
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
    paddingBottom: spacing.xxl + spacing.lg,
  },

  // Hero
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  heroRestaurant: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
  },
  heroTotal: {
    fontSize: 52,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -2,
  },
  heroSub: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },

  // Tip pill
  tipPill: {
    borderWidth: 1,
    borderColor: colors.accentDim,
    backgroundColor: '#F0FAF5',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    minWidth: 120,
    alignItems: 'center',
  },
  tipPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  tipPillText: {
    fontSize: fontSize.sm,
    color: colors.accent,
    fontWeight: '600',
  },
  tipEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipEditLabel: {
    fontSize: fontSize.sm,
    color: colors.accent,
    fontWeight: '600',
  },
  tipInput: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.accent,
    minWidth: 50,
    padding: 0,
  },

  // Totals row
  totalsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
  },
  totalItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  totalItemLabel: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  totalItemValue: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  totalItemDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },

  // Section label
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 0.8,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },

  // Person cards
  personCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  personCardInner: {
    padding: spacing.md,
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
  personAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personAvatarText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  personName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  youLabel: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    fontWeight: '500',
    marginTop: 1,
  },
  personTotal: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },

  // Items
  itemsList: {
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    gap: spacing.xs,
  },
  itemDot: {
    fontSize: fontSize.md,
    color: colors.textTertiary,
    width: 10,
  },
  itemName: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    flex: 1,
  },
  itemShare: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // Breakdown
  breakdownRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    paddingTop: spacing.sm,
  },
  breakdownItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  breakdownDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  breakdownLabel: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  breakdownValue: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // WS Button
  wsButton: {
    backgroundColor: '#F0FAF5',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(45,198,114,0.25)',
  },
  wsButtonText: {
    color: colors.success,
    fontSize: fontSize.sm,
    fontWeight: '700',
  },

  // Self badge
  selfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
  },
  selfBadgeText: {
    color: colors.accent,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },

  // Start over
  startOverBtn: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  startOverText: {
    color: colors.textTertiary,
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
});
