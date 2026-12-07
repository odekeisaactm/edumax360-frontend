'use client';

import PaySubscriptionModal from '@/components/billing/PaySubscriptionModal';

export default function SubscriptionPayPage() {
  return <PaySubscriptionModal onClose={() => window.history.back()} onPaid={() => window.history.back()} />;
}
