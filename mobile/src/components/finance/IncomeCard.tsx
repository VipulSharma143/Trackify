import { useTheme } from '../../theme/ThemeContext';
import type { CurrencyCode } from '../../types/finance.types';
import { formatCurrency } from '../../utils/format';
import { SummaryCard } from '../common/SummaryCard';

type IncomeCardProps = {
  amount: number;
  currency: CurrencyCode;
  title?: string;
  subtitle?: string;
  onPress?: () => void;
};

export function IncomeCard({
  amount,
  currency,
  title = 'Total Income',
  subtitle,
  onPress,
}: IncomeCardProps): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <SummaryCard
      title={title}
      value={formatCurrency(amount, currency)}
      subtitle={subtitle}
      icon="arrow-down"
      accentColor={colors.income}
      softBackground={colors.incomeSoft}
      onPress={onPress}
    />
  );
}
