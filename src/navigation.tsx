import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ParsedReceipt, Person, Transaction } from './types/receipt';
import { colors, fontSize } from './utils/theme';

import TransactionsScreen from './screens/TransactionsScreen';
import TransactionDetailScreen from './screens/TransactionDetailScreen';
import ChatScreen from './screens/ChatScreen';
import SummaryScreen from './screens/SummaryScreen';

export type RootStackParamList = {
  Transactions: undefined;
  TransactionDetail: {
    transaction: Transaction;
  };
  Chat: {
    ocrText: string;
    transactionAmount: number;
    merchantName: string;
    sessionId: string;
  };
  Summary: {
    receipt: ParsedReceipt;
    people: Person[];
    sessionId: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const wsTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.background,
    text: colors.textPrimary,
    border: colors.border,
    notification: colors.accent,
  },
};

export default function Navigation() {
  return (
    <NavigationContainer theme={wsTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.accent,
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: fontSize.md,
            color: colors.textPrimary,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen
          name="Transactions"
          component={TransactionsScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="TransactionDetail"
          component={TransactionDetailScreen}
          options={{
            title: '',
            headerBackTitle: 'Back',
            headerTransparent: true,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={{
            title: 'Split',
            headerBackTitle: 'Back',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="Summary"
          component={SummaryScreen}
          options={{
            title: 'Summary',
            headerBackTitle: 'Back',
            animation: 'fade_from_bottom',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
