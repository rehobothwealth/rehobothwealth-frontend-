import type { PortfolioFormOutput, PortfolioFormValues } from '@/lib/validation/schemas';
import type { Portfolio } from '@/types/api';

export const EMPTY_PORTFOLIO_FORM_VALUES: PortfolioFormValues = {
  name: '',
  description: '',
  baseCurrency: 'USD',
};

export function portfolioFormDefaults(portfolio: Portfolio | null): PortfolioFormValues {
  if (!portfolio) {
    return EMPTY_PORTFOLIO_FORM_VALUES;
  }
  return {
    name: portfolio.name,
    description: portfolio.description ?? '',
    baseCurrency: portfolio.baseCurrency,
  };
}

export function toPortfolioPayload(values: PortfolioFormOutput | PortfolioFormValues) {
  return {
    name: values.name,
    description: values.description || undefined,
    baseCurrency: values.baseCurrency,
  };
}
