export function hasListingEditorAccess(id: number, configuredIds?: string) {
  return (configuredIds ?? '').split(',').some(value => value.trim() !== '' && Number(value.trim()) === id);
}

export function listingUploaderLabel(id: number | null, name: string, configuredLabels?: string) {
  try {
    const labels = JSON.parse(configuredLabels || '{}');
    const label = labels[String(id)];
    return typeof label === 'string' && label.trim() ? label.trim() : name;
  } catch { return name; }
}
