import type { Metadata } from 'next';
import { OnboardingView } from '@/features/authentication/components/onboarding-view';

export const metadata: Metadata = {
  title: 'Welcome',
  description: 'Review your verified wallet and session before opening the dashboard.',
};

export default function OnboardingPage() {
  return <OnboardingView />;
}
