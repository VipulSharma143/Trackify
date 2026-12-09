import { useTheme } from '../../theme/ThemeContext';
import type { CurrencyCode } from '../../types/finance.types';
import { formatCurrency } from '../../utils/format';
import { SummaryCard } from '../common/SummaryCard';

type ExpenseCardProps = {
  amount: number;
  currency: CurrencyCode;
  title?: string;
  subtitle?: string;
  onPress?: () => void;
};

export function ExpenseCard({
  amount,
  currency,
  title = 'Total Expenses',
  subtitle,
  onPress,
}: ExpenseCardProps): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <SummaryCard
      title={title}
      value={formatCurrency(amount, currency)}
      subtitle={subtitle}
      icon="arrow-up"
      accentColor={colors.expense}
      softBackground={colors.expenseSoft}
      onPress={onPress}
    />
  );
}
