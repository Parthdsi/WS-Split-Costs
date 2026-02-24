import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ParsedReceipt, Person, Transaction } from './types/receipt';
import { colors, fontSize } from './utils/theme';

import TransactionsScreen from './screens/TransactionsScreen';
import TransactionDetailScreen from './screens/TransactionDetailScreen';
import ItemsScreen from './screens/ItemsScreen';
import SummaryScreen from './screens/SummaryScreen';

export type RootStackParamList = {
  Transactions: undefined;
  TransactionDetail: {
    transaction: Transaction;
  };
  Items: {
    receipt: ParsedReceipt;
    imageUri: string;
    transactionAmount?: number;
    merchantName?: string;
  };
  Summary: {
    receipt: ParsedReceipt;
    people: Person[];
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const darkTheme = {
  ...DefaultTheme,
  dark: true,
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
    <NavigationContainer theme={darkTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: fontSize.md,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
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
          }}
        />
        <Stack.Screen
          name="Items"
          component={ItemsScreen}
          options={{
            title: 'Assign Items',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen
          name="Summary"
          component={SummaryScreen}
          options={{
            title: 'Summary',
            headerBackTitle: 'Back',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
