import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
  message: string;
};

/**
 * Top-level error boundary so unexpected render exceptions degrade gracefully
 * without exposing raw stack traces or losing stored data.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Kept local-only; avoid logging sensitive financial records.
  }

  private handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <View style={styles.root}>
        <Text style={styles.eyebrow}>AVORA RECOVERY</Text>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>
          Your local records remain safely stored on this device.{' '}
          {this.state.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={this.handleRecover}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Reload Interface</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0A0A0C',
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '700',
    color: '#D71921',
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F5F5F7',
    marginBottom: 10,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: '#A1A1AA',
    textAlign: 'center',
    maxWidth: 340,
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  buttonText: {
    color: '#0A0A0C',
    fontWeight: '700',
    fontSize: 14,
  },
});
