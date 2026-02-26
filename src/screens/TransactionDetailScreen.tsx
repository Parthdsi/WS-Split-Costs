import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ActionSheetIOS,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';
import { formatCurrency } from '../utils/calculations';
import { formatTransactionDate } from '../data/transactions';
import { extractReceiptText } from '../services/ocr';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'TransactionDetail'>;
  route: RouteProp<RootStackParamList, 'TransactionDetail'>;
};

export default function TransactionDetailScreen({ navigation, route }: Props) {
  const { transaction } = route.params;
  const [loading, setLoading] = useState(false);

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant photo library access to upload receipts.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      await processImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera access to photograph receipts.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      await processImage(result.assets[0].uri);
    }
  };

  const processImage = async (uri: string) => {
    setLoading(true);
    try {
      const ocrText = await extractReceiptText(uri);
      console.log('=== OCR TEXT ===');
      console.log(ocrText);
      console.log('================');
      navigation.navigate('Chat', {
        ocrText,
        transactionAmount: transaction.amount,
        merchantName: transaction.merchant,
        sessionId: `${transaction.id}-${Date.now()}`,
      });
    } catch (error: any) {
      console.error('OCR error:', error);
      Alert.alert('Error', error.message || 'Failed to read receipt text.');
    } finally {
      setLoading(false);
    }
  };

  const handleSplit = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Take Photo', 'Choose from Library', 'Cancel'],
          cancelButtonIndex: 2,
          title: 'Upload Receipt',
          message: 'Take a photo of the receipt or choose one from your library.',
        },
        (index) => {
          if (index === 0) takePhoto();
          if (index === 1) pickFromGallery();
        }
      );
    } else {
      Alert.alert('Upload Receipt', 'How would you like to add the receipt?', [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickFromGallery },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.topSection}>
          <View style={styles.iconLarge}>
            <Text style={styles.iconLargeText}>{transaction.icon}</Text>
          </View>
          <Text style={styles.amount}>-{formatCurrency(transaction.amount)}</Text>
          <Text style={styles.merchant}>{transaction.merchant}</Text>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>{transaction.category}</Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <DetailRow label="Status" value="Completed" valueColor={colors.accent} />
          <DetailRow label="Date" value={formatTransactionDate(transaction.date)} />
          <DetailRow label="Card" value="Wealthsimple Cash" />
          <DetailRow label="Transaction ID" value={transaction.id.toUpperCase()} last />
        </View>

        <TouchableOpacity
          style={[styles.splitBtn, loading && styles.splitBtnDisabled]}
          onPress={handleSplit}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.splitBtnText}>  Reading receipt...</Text>
            </View>
          ) : (
            <Text style={styles.splitBtnText}>Split with others</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

function DetailRow({
  label,
  value,
  valueColor,
  last,
}: {
  label: string;
  value: string;
  valueColor?: string;
  last?: boolean;
}) {
  return (
    <View style={[detailStyles.row, !last && detailStyles.rowBorder]}>
      <Text style={detailStyles.label}>{label}</Text>
      <Text style={[detailStyles.value, valueColor ? { color: valueColor } : undefined]}>
        {value}
      </Text>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  label: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  value: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: '500',
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  topSection: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  iconLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  iconLargeText: {
    fontSize: 30,
  },
  amount: {
    fontSize: fontSize.hero,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  merchant: {
    fontSize: fontSize.lg,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  categoryPill: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
  },
  categoryText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  splitBtn: {
    backgroundColor: colors.accent,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md + 4,
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: spacing.lg,
  },
  splitBtnDisabled: {
    opacity: 0.6,
  },
  splitBtnText: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
