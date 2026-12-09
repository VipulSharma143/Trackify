import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type LinkingOptions,
  type Theme as NavigationTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useMemo } from 'react';
import { Platform } from 'react-native';
import { routePaths } from '../constants/routes';
import { AboutScreen } from '../screens/AboutScreen';
import { CategoryManagerScreen } from '../screens/CategoryManagerScreen';
import { DiagnosticsScreen } from '../screens/DiagnosticsScreen';
import { GroupRoadmapScreen } from '../screens/GroupRoadmapScreen';
import { MainTabsScreen } from '../screens/MainTabsScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { RecurringManagerScreen } from '../screens/RecurringManagerScreen';
import { RemindersScreen } from '../screens/RemindersScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { TransactionDetailScreen } from '../screens/TransactionDetailScreen';
import { TransactionFormScreen } from '../screens/TransactionFormScreen';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Enables browser URLs and refresh/deep links on web only.
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [],
  config: { screens: routePaths },
};

export function AppNavigator(): React.JSX.Element {
  const { isDark, colors } = useTheme();

  const navTheme = useMemo<NavigationTheme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [isDark, colors]);

  return (
    <NavigationContainer
      theme={navTheme}
      linking={Platform.OS === 'web' ? linking : undefined}
    >
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="MainTabs" component={MainTabsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen
          name="TransactionForm"
          component={TransactionFormScreen}
          options={{ presentation: 'modal' }}
        />
        <Stack.Screen
          name="TransactionDetail"
          component={TransactionDetailScreen}
        />
        <Stack.Screen
          name="CategoryManager"
          component={CategoryManagerScreen}
        />
        <Stack.Screen
          name="RecurringManager"
          component={RecurringManagerScreen}
        />
        <Stack.Screen name="Reminders" component={RemindersScreen} />
        <Stack.Screen name="Diagnostics" component={DiagnosticsScreen} />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="GroupRoadmap" component={GroupRoadmapScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
