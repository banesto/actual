import { useQuery } from '@tanstack/react-query';

import { payeeQueries } from '#payees/queries';

export function usePayeeTransactionCounts() {
  return useQuery(payeeQueries.transactionCounts());
}
