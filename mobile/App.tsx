import { useEffect, useState } from 'react';
import { AppState, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/common/ErrorBoundary';
import { FinanceProvider, useFinance } from './src/context/FinanceContext';
import { LifeProvider } from './src/context/LifeContext';
import { ToastProvider } from './src/context/ToastContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AppLockScreen } from './src/screens/AppLockScreen';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

function AppRoot(): React.JSX.Element {
  const { isDark } = useTheme();
  const { isHydrated, preferences } = useFinance();
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (isHydrated && preferences.appLockEnabled) {
      setLocked(true);
    } else if (isHydrated && !preferences.appLockEnabled) {
      setLocked(false);
    }
  }, [isHydrated, preferences.appLockEnabled]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background' && preferences.appLockEnabled) {
        setLocked(true);
      }
    });
    return () => sub.remove();
  }, [preferences.appLockEnabled]);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <AppNavigator />
      {locked && preferences.appLockEnabled ? (
        <AppLockScreen
          useDeviceAuth={preferences.appLockUseDeviceAuth}
          pinHash={preferences.appLockPinHash}
          pinSalt={preferences.appLockPinSalt}
          onUnlocked={() => setLocked(false)}
        />
      ) : null}
    </>
  );
}

export default function App(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <FinanceProvider>
              <LifeProvider>
                <AppRoot />
              </LifeProvider>
            </FinanceProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
