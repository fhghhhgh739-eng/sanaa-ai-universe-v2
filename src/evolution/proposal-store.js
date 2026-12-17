const STORAGE_KEY = 'sanaa.evolution.proposals.v1';

/** Browser-local proposal storage. No network calls and no code modification. */
export function loadProposals(storage = globalThis.localStorage) {
  try {
    const parsed = JSON.parse(storage?.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProposals(proposals, storage = globalThis.localStorage) {
  if (!storage?.setItem) throw new Error('Local storage is unavailable');
  storage.setItem(STORAGE_KEY, JSON.stringify(proposals));
  return proposals.length;
}

export function approveProposal(proposals, id) {
  return proposals.map(p => p.id === id ? { ...p, status: 'approved-for-manual-implementation' } : p);
}
