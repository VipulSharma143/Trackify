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
import { AccountScreen } from '../screens/AccountScreen';
import { BackupScreen } from '../screens/BackupScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { CategoryManagerScreen } from '../screens/CategoryManagerScreen';
import { CustomizationStudioScreen } from '../screens/CustomizationStudioScreen';
import { DiagnosticsScreen } from '../screens/DiagnosticsScreen';
import { GlobalSearchScreen } from '../screens/GlobalSearchScreen';
import { GoalsScreen } from '../screens/GoalsScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { GroupExpenseFormScreen } from '../screens/GroupExpenseFormScreen';
import { GroupRoadmapScreen } from '../screens/GroupRoadmapScreen';
import { GroupsScreen } from '../screens/GroupsScreen';
import { HabitsScreen } from '../screens/HabitsScreen';
import { MainTabsScreen } from '../screens/MainTabsScreen';
import { NotesScreen } from '../screens/NotesScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { RecurringManagerScreen } from '../screens/RecurringManagerScreen';
import { RemindersScreen } from '../screens/RemindersScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { TasksScreen } from '../screens/TasksScreen';
import { TransactionDetailScreen } from '../screens/TransactionDetailScreen';
import { TransactionFormScreen } from '../screens/TransactionFormScreen';
import { UpdatesScreen } from '../screens/UpdatesScreen';
import { WhatsNewScreen } from '../screens/WhatsNewScreen';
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
        <Stack.Screen
          name="Splash"
          component={SplashScreen}
          options={{ animation: 'fade', animationDuration: 160 }}
        />
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ animation: 'fade', animationDuration: 180 }}
        />
        <Stack.Screen
          name="MainTabs"
          component={MainTabsScreen}
          options={{ animation: 'fade', animationDuration: 180 }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen
          name="CustomizationStudio"
          component={CustomizationStudioScreen}
        />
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
        <Stack.Screen name="Groups" component={GroupsScreen} />
        <Stack.Screen name="GroupDetail" component={GroupDetailScreen} />
        <Stack.Screen
          name="GroupExpenseForm"
          component={GroupExpenseFormScreen}
          options={{ presentation: 'modal' }}
        />
        <Stack.Screen name="Tasks" component={TasksScreen} />
        <Stack.Screen name="Habits" component={HabitsScreen} />
        <Stack.Screen name="Calendar" component={CalendarScreen} />
        <Stack.Screen name="Notes" component={NotesScreen} />
        <Stack.Screen name="Goals" component={GoalsScreen} />
        <Stack.Screen name="GlobalSearch" component={GlobalSearchScreen} />
        <Stack.Screen name="Updates" component={UpdatesScreen} />
        <Stack.Screen name="WhatsNew" component={WhatsNewScreen} />
        <Stack.Screen name="Backup" component={BackupScreen} />
        <Stack.Screen name="Account" component={AccountScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
