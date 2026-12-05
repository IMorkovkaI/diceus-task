export function strength(score: number): string {
  if (score >= 80) return 'Very Strong';
  if (score >= 65) return 'Strong';
  if (score >= 45) return 'Moderate';
  return 'Low';
}

export function policyIcon(lob: string): string {
  const name = lob.toLowerCase();
  if (name.includes('cargo') || name.includes('marine')) return 'ship';
  if (name.includes('property')) return 'building';
  if (name.includes('umbrella')) return 'umbrella';
  if (name.includes('workers')) return 'briefcase';
  if (name.includes('auto')) return 'truck';
  return 'shield';
}

export interface AccountInfo {
  title: string;
  lines: string[];
}
