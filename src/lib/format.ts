const dateFormatter = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const numberFormatter = new Intl.NumberFormat('en-US');

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatNumber(value: number | string | null | undefined) {
  return numberFormatter.format(Number(value) || 0);
}

export function formatBytes(bytes: number | string | null | undefined) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export function shortChecksum(checksum: string | null | undefined) {
  if (!checksum) return '';
  const hex = checksum.replace(/^sha256:/, '');
  return `${hex.slice(0, 12)}…`;
}
