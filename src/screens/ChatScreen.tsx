import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';
import { ChatMessage } from '../types/receipt';
import { chat } from '../services/gemini';
import { formatCurrency } from '../utils/calculations';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Chat'>;
  route: RouteProp<RootStackParamList, 'Chat'>;
};

export default function ChatScreen({ navigation, route }: Props) {
  const { ocrText, transactionAmount, merchantName, sessionId } = route.params;

  const initialMessage: ChatMessage = {
    id: 'init',
    role: 'assistant',
    text: `I can see the receipt from ${merchantName}. Tell me who was there and what each person had — for example: "Parth had the burger and fries, Heet had the pasta."`,
  };

  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showReceipt, setShowReceipt] = useState(true);
  const [lastAssignment, setLastAssignment] = useState<{
    receipt: import('../types/receipt').ParsedReceipt;
    people: import('../types/receipt').Person[];
  } | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);
    setShowReceipt(false);

    try {
      const historyForApi = updatedMessages.filter((m) => m.id !== 'init');
      const result = await chat(ocrText, merchantName, text, historyForApi.slice(0, -1));

      if (result.assignment) {
        setLastAssignment(result.assignment);
        const confirmMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: "Got it! I've assigned everything. Here's the split.",
        };
        setMessages([...updatedMessages, confirmMsg]);

        setTimeout(() => {
          navigation.navigate('Summary', {
            receipt: result.assignment!.receipt,
            people: result.assignment!.people,
            sessionId,
          });
        }, 800);
      } else {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: result.message,
        };
        setMessages([...updatedMessages, assistantMsg]);
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      Alert.alert('Error', error.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
        <Text style={[styles.bubbleText, isUser ? styles.userText : styles.assistantText]}>
          {item.text}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <StatusBar style="dark" />
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <View style={styles.txnHeader}>
              <Text style={styles.txnAmount}>-{formatCurrency(transactionAmount)}</Text>
              <Text style={styles.txnMerchant}>{merchantName}</Text>
            </View>
            {showReceipt && (
              <TouchableOpacity
                style={styles.receiptCard}
                onPress={() => setShowReceipt(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.receiptLabel}>RECEIPT TEXT (tap to hide)</Text>
                <Text style={styles.receiptText} numberOfLines={12}>
                  {ocrText}
                </Text>
              </TouchableOpacity>
            )}
            {!showReceipt && (
              <TouchableOpacity onPress={() => setShowReceipt(true)}>
                <Text style={styles.showReceiptBtn}>Show receipt text</Text>
              </TouchableOpacity>
            )}
          </>
        }
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {loading && (
        <View style={styles.typingRow}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={styles.typingText}>  Thinking...</Text>
        </View>
      )}

      {lastAssignment && (
        <TouchableOpacity
          style={styles.viewSplitBtn}
          onPress={() => navigation.navigate('Summary', {
            receipt: lastAssignment.receipt,
            people: lastAssignment.people,
            sessionId,
          })}
        >
          <Text style={styles.viewSplitText}>View Split →</Text>
        </TouchableOpacity>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="e.g. Parth had the burger, Heet had the pasta..."
          placeholderTextColor={colors.textTertiary}
          multiline
          maxLength={500}
          editable={!loading}
          onSubmitEditing={sendMessage}
          blurOnSubmit
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!input.trim() || loading}
        >
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.md,
  },
  txnHeader: {
    alignItems: 'center',
    paddingBottom: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    marginBottom: spacing.md,
  },
  txnAmount: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  txnMerchant: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  receiptCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  receiptLabel: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  receiptText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 16,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  showReceiptBtn: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
  },
  userBubble: {
    backgroundColor: colors.accent,
    alignSelf: 'flex-end',
    borderBottomRightRadius: spacing.xs,
  },
  assistantBubble: {
    backgroundColor: colors.surface,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: spacing.xs,
  },
  bubbleText: {
    fontSize: fontSize.md,
    lineHeight: 21,
  },
  userText: {
    color: '#FFFFFF',
  },
  assistantText: {
    color: colors.textPrimary,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  typingText: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    paddingBottom: spacing.lg + spacing.sm,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontSize: fontSize.md,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.3,
  },
  sendBtnText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  viewSplitBtn: {
    backgroundColor: colors.accent,
    marginHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  viewSplitText: {
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: '700',
  },
});
