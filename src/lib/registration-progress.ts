export function approvedCustomerCode(progress: { approved: boolean; customer_code: string | null }): string | null {
  return progress.approved && progress.customer_code && /^[A-F0-9]{16}$/.test(progress.customer_code) ? progress.customer_code : null;
}