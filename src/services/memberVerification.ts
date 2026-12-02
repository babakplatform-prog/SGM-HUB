export function getMemberVerificationUrl(membershipId: string): string {
  if (typeof window === 'undefined') {
    return `/?verify=${encodeURIComponent(membershipId)}#verify`;
  }
  return `${window.location.origin}/?verify=${encodeURIComponent(membershipId)}#verify`;
}

export function maskVoterVin(vin: string): string {
  const clean = vin.trim().toUpperCase();
  if (clean.length <= 8) return clean;
  return `${clean.slice(0, 5)}${'•'.repeat(Math.max(4, clean.length - 9))}${clean.slice(-4)}`;
}
