import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/common/ErrorBoundary';
import { AuthProvider } from './src/context/AuthContext';
import { FinanceProvider, useFinance } from './src/context/FinanceContext';
import { GroupProvider } from './src/context/GroupContext';
import { LifeProvider } from './src/context/LifeContext';
import { ToastProvider } from './src/context/ToastContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AppLockScreen } from './src/screens/AppLockScreen';
import { isDeviceAuthInProgress } from './src/services/security.service';
import { confirmBootSuccess } from './src/services/otaUpdate.service';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { configureOtaAndroidAssets } from './src/utils/configureOtaAssets';

configureOtaAndroidAssets();

function AppRoot(): React.JSX.Element {
  const { isDark } = useTheme();
  const { isHydrated, preferences } = useFinance();
  const [locked, setLocked] = useState(false);
  const coldStartCheckedRef = useRef(false);

  const hasValidCredential = Boolean(
    preferences.appLockPinHash || preferences.appLockUseDeviceAuth,
  );

  // Confirm healthy OTA JS boot immediately once root component mounts.
  useEffect(() => {
    confirmBootSuccess().catch(() => undefined);
  }, []);

  // Lock once on initial app launch when App Lock is enabled (never while toggling inside Settings).
  useEffect(() => {
    if (!isHydrated) return;
    if (!preferences.appLockEnabled || !hasValidCredential) {
      setLocked(false);
      coldStartCheckedRef.current = true;
      return;
    }
    if (!coldStartCheckedRef.current) {
      coldStartCheckedRef.current = true;
      setLocked(true);
    }
  }, [hasValidCredential, isHydrated, preferences.appLockEnabled]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (
        state === 'background' &&
        preferences.appLockEnabled &&
        hasValidCredential &&
        !isDeviceAuthInProgress()
      ) {
        setLocked(true);
      }
    });
    return () => sub.remove();
  }, [hasValidCredential, preferences.appLockEnabled]);

  const handleUnlocked = useCallback(() => {
    setLocked(false);
  }, []);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <AppNavigator />
      {locked && preferences.appLockEnabled && hasValidCredential ? (
        <AppLockScreen
          useDeviceAuth={preferences.appLockUseDeviceAuth}
          pinHash={preferences.appLockPinHash}
          pinSalt={preferences.appLockPinSalt}
          onUnlocked={handleUnlocked}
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
                <GroupProvider>
                  <AuthProvider>
                    <AppRoot />
                  </AuthProvider>
                </GroupProvider>
              </LifeProvider>
            </FinanceProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
