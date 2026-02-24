import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { colors, spacing, fontSize, borderRadius, personColors } from '../utils/theme';
import { LineItem, Person, ParsedReceipt } from '../types/receipt';
import { formatCurrency } from '../utils/calculations';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Items'>;
  route: RouteProp<RootStackParamList, 'Items'>;
};

export default function ItemsScreen({ navigation, route }: Props) {
  const { receipt: initialReceipt, transactionAmount, merchantName } = route.params;
  const [receipt, setReceipt] = useState<ParsedReceipt>(initialReceipt);
  const [people, setPeople] = useState<Person[]>([]);
  const [newPersonName, setNewPersonName] = useState('');
  const [editingTip, setEditingTip] = useState(false);
  const [tipInput, setTipInput] = useState(String(receipt.tip));

  const addPerson = () => {
    const name = newPersonName.trim();
    if (!name) return;
    if (people.find((p) => p.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate', 'This person has already been added.');
      return;
    }
    const newPerson: Person = {
      id: `person-${Date.now()}`,
      name,
      color: personColors[people.length % personColors.length],
    };
    setPeople([...people, newPerson]);
    setNewPersonName('');
  };

  const removePerson = (id: string) => {
    setPeople(people.filter((p) => p.id !== id));
    setReceipt({
      ...receipt,
      items: receipt.items.map((item) => ({
        ...item,
        assignedTo: item.assignedTo.filter((pid) => pid !== id),
      })),
    });
  };

  const toggleAssignment = (itemId: string, personId: string) => {
    setReceipt({
      ...receipt,
      items: receipt.items.map((item) => {
        if (item.id !== itemId) return item;
        const isAssigned = item.assignedTo.includes(personId);
        return {
          ...item,
          assignedTo: isAssigned
            ? item.assignedTo.filter((id) => id !== personId)
            : [...item.assignedTo, personId],
        };
      }),
    });
  };

  const assignAllToPerson = (personId: string) => {
    setReceipt({
      ...receipt,
      items: receipt.items.map((item) => ({
        ...item,
        assignedTo: item.assignedTo.includes(personId)
          ? item.assignedTo
          : [...item.assignedTo, personId],
      })),
    });
  };

  const allAssigned = receipt.items.every((item) => item.assignedTo.length > 0);

  const saveTip = () => {
    const val = parseFloat(tipInput) || 0;
    setReceipt({ ...receipt, tip: val });
    setEditingTip(false);
  };

  const canProceed = people.length >= 2 && allAssigned;

  const renderItem = ({ item }: { item: LineItem }) => (
    <View style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.quantity > 1 ? `${item.quantity}× ` : ''}{item.name}
        </Text>
        <Text style={styles.itemPrice}>{formatCurrency(item.price * item.quantity)}</Text>
      </View>

      {people.length > 0 && (
        <View style={styles.chipRow}>
          {people.map((person) => {
            const isAssigned = item.assignedTo.includes(person.id);
            return (
              <TouchableOpacity
                key={person.id}
                style={[
                  styles.chip,
                  isAssigned && { backgroundColor: person.color + '25', borderColor: person.color },
                ]}
                onPress={() => toggleAssignment(item.id, person.id)}
              >
                <View
                  style={[styles.chipDot, { backgroundColor: isAssigned ? person.color : colors.textTertiary }]}
                />
                <Text
                  style={[styles.chipText, isAssigned && { color: person.color }]}
                >
                  {person.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {transactionAmount != null && (
          <View style={styles.txnBanner}>
            <Text style={styles.txnBannerLabel}>Wealthsimple transaction</Text>
            <Text style={styles.txnBannerAmount}>{formatCurrency(transactionAmount)}</Text>
            {merchantName ? <Text style={styles.txnBannerMerchant}>{merchantName}</Text> : null}
          </View>
        )}
        <Text style={styles.restaurantName}>{receipt.restaurantName}</Text>

        {/* People Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>People</Text>
          <View style={styles.addPersonRow}>
            <TextInput
              style={styles.personInput}
              value={newPersonName}
              onChangeText={setNewPersonName}
              placeholder="Add a name..."
              placeholderTextColor={colors.textTertiary}
              onSubmitEditing={addPerson}
              returnKeyType="done"
            />
            <TouchableOpacity
              style={[styles.addBtn, !newPersonName.trim() && styles.addBtnDisabled]}
              onPress={addPerson}
              disabled={!newPersonName.trim()}
            >
              <Text style={styles.addBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {people.length > 0 && (
            <View style={styles.peopleRow}>
              {people.map((person) => (
                <TouchableOpacity
                  key={person.id}
                  style={[styles.personTag, { backgroundColor: person.color + '20', borderColor: person.color }]}
                  onLongPress={() => {
                    Alert.alert(
                      person.name,
                      'What would you like to do?',
                      [
                        { text: 'Assign All Items', onPress: () => assignAllToPerson(person.id) },
                        { text: 'Remove', style: 'destructive', onPress: () => removePerson(person.id) },
                        { text: 'Cancel', style: 'cancel' },
                      ]
                    );
                  }}
                >
                  <View style={[styles.personDot, { backgroundColor: person.color }]} />
                  <Text style={[styles.personTagText, { color: person.color }]}>{person.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {people.length === 0 && (
            <Text style={styles.hint}>Add at least 2 people to split with</Text>
          )}
          {people.length > 0 && (
            <Text style={styles.hint}>Long-press a name for options</Text>
          )}
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Items ({receipt.items.length})
          </Text>
          {people.length > 0 && (
            <Text style={styles.sectionSubtitle}>
              Tap names under each item to assign
            </Text>
          )}
        </View>

        {receipt.items.map((item) => (
          <View key={item.id}>{renderItem({ item })}</View>
        ))}

        {/* Totals */}
        <View style={styles.totalsCard}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>{formatCurrency(receipt.subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tax</Text>
            <Text style={styles.totalValue}>{formatCurrency(receipt.tax)}</Text>
          </View>
          <View style={styles.totalRow}>
            <TouchableOpacity onPress={() => setEditingTip(true)}>
              <Text style={[styles.totalLabel, styles.editableLabel]}>
                Tip {!editingTip && '✎'}
              </Text>
            </TouchableOpacity>
            {editingTip ? (
              <View style={styles.tipEditRow}>
                <Text style={styles.tipDollar}>$</Text>
                <TextInput
                  style={styles.tipInput}
                  value={tipInput}
                  onChangeText={setTipInput}
                  keyboardType="decimal-pad"
                  autoFocus
                  onBlur={saveTip}
                  onSubmitEditing={saveTip}
                />
              </View>
            ) : (
              <Text style={styles.totalValue}>{formatCurrency(receipt.tip)}</Text>
            )}
          </View>
          <View style={[styles.totalRow, styles.totalRowFinal]}>
            <Text style={styles.totalLabelBold}>Total</Text>
            <Text style={styles.totalValueBold}>{formatCurrency(receipt.subtotal + receipt.tax + receipt.tip)}</Text>
          </View>
        </View>

        {!allAssigned && people.length >= 2 && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningText}>
              Assign all items to at least one person to continue
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueBtn, !canProceed && styles.continueBtnDisabled]}
          onPress={() => {
            navigation.navigate('Summary', {
              receipt,
              people,
            });
          }}
          disabled={!canProceed}
        >
          <Text style={styles.continueBtnText}>
            {people.length < 2 ? 'Add at least 2 people' : !allAssigned ? 'Assign all items' : 'View Split'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 100,
  },
  txnBanner: {
    backgroundColor: colors.accentDim,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  txnBannerLabel: {
    fontSize: fontSize.xs,
    color: colors.accent,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  txnBannerAmount: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.accent,
    marginTop: spacing.xs,
  },
  txnBannerMerchant: {
    fontSize: fontSize.sm,
    color: colors.accent,
    marginTop: 2,
    opacity: 0.7,
  },
  restaurantName: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  addPersonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  personInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontSize: fontSize.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    opacity: 0.3,
  },
  addBtnText: {
    fontSize: fontSize.xl,
    fontWeight: '600',
    color: colors.background,
  },
  peopleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  personTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    gap: spacing.xs,
  },
  personDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  personTagText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  hint: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: '500',
    flex: 1,
    marginRight: spacing.md,
  },
  itemPrice: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chipText: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    fontWeight: '500',
  },
  totalsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  totalRowFinal: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.xs,
    paddingTop: spacing.md,
  },
  totalLabel: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  editableLabel: {
    color: colors.accent,
  },
  totalValue: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  totalLabelBold: {
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  totalValueBold: {
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  tipEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipDollar: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    marginRight: 2,
  },
  tipInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: '500',
    minWidth: 70,
    textAlign: 'right',
  },
  warningBanner: {
    backgroundColor: colors.errorDim,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  warningText: {
    color: colors.error,
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    paddingBottom: spacing.xl + spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  continueBtn: {
    backgroundColor: colors.accent,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  continueBtnDisabled: {
    backgroundColor: colors.surfaceHighlight,
  },
  continueBtnText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.background,
  },
});
