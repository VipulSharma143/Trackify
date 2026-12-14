/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { AuthProvider } from '../src/context/AuthContext';
import { FinanceProvider } from '../src/context/FinanceContext';
import { LifeProvider } from '../src/context/LifeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { ThemeProvider } from '../src/theme/ThemeContext';

test('renders Trackify root app cleanly', async () => {
  jest.useFakeTimers();
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  await ReactTestRenderer.act(async () => {
    jest.runOnlyPendingTimers();
  });
  await ReactTestRenderer.act(async () => {
    renderer?.unmount();
  });
  jest.useRealTimers();
});

test('SettingsScreen keeps INR, JPY, EUR and all currencies visible when selected and applies changes', async () => {
  const mockNav = {
    goBack: jest.fn(),
    navigate: jest.fn(),
  } as unknown as React.ComponentProps<typeof SettingsScreen>['navigation'];
  const mockRoute = {
    key: 'Settings',
    name: 'Settings',
  } as React.ComponentProps<typeof SettingsScreen>['route'];

  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <ToastProvider>
          <FinanceProvider>
            <LifeProvider>
              <AuthProvider>
                <SettingsScreen navigation={mockNav} route={mockRoute} />
              </AuthProvider>
            </LifeProvider>
          </FinanceProvider>
        </ToastProvider>
      </ThemeProvider>,
    );
  });

  const root = renderer!.root;
  const codes = ['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'];
  for (const targetCode of ['INR', 'JPY', 'EUR']) {
    const chip = root.findByProps({ testID: `currency-${targetCode}` });
    await ReactTestRenderer.act(async () => {
      chip.props.onPress();
    });
    for (const c of codes) {
      expect(root.findByProps({ testID: `currency-${c}` })).toBeTruthy();
    }
  }

  const applyBtn = root.findAll(
    node =>
      typeof node.props?.title === 'string' &&
      node.props.title.startsWith('APPLY (EUR'),
  )[0];
  expect(applyBtn).toBeTruthy();
  await ReactTestRenderer.act(async () => {
    await applyBtn.props.onPress();
  });
  expect(root.findByProps({ label: 'Applied (€ EUR · Monday)' })).toBeTruthy();

  await ReactTestRenderer.act(async () => {
    renderer?.unmount();
  });
});
