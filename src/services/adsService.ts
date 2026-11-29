import type {AdItem, AdPlacement} from '../types';
import {apiSimulateLatency, readStore, writeStore} from './apiClient';

export async function listAds(placement?: AdPlacement, activeOnly = false): Promise<AdItem[]> {
  const store = readStore();
  let items = [...store.ads].sort((a, b) => a.sortOrder - b.sortOrder);
  if (placement) {
    items = items.filter((ad) => ad.placement === placement);
  }
  if (activeOnly) {
    items = items.filter((ad) => ad.active);
  }
  return apiSimulateLatency(items);
}

export async function saveAd(ad: Omit<AdItem, 'id'> & {id?: string}): Promise<AdItem> {
  const store = readStore();
  if (ad.id) {
    let saved: AdItem | null = null;
    store.ads = store.ads.map((item) => {
      if (item.id === ad.id) {
        saved = {...item, ...ad} as AdItem;
        return saved;
      }
      return item;
    });
    writeStore(store);
    return apiSimulateLatency(saved ?? (ad as AdItem));
  }

  const created: AdItem = {
    ...ad,
    id: `ad-${Date.now()}`,
  };
  store.ads = [...store.ads, created];
  writeStore(store);
  return apiSimulateLatency(created);
}

export async function toggleAdStatus(adId: string): Promise<AdItem[]> {
  const store = readStore();
  store.ads = store.ads.map((ad) => (ad.id === adId ? {...ad, active: !ad.active} : ad));
  writeStore(store);
  return apiSimulateLatency([...store.ads].sort((a, b) => a.sortOrder - b.sortOrder));
}

export async function deleteAd(adId: string): Promise<AdItem[]> {
  const store = readStore();
  store.ads = store.ads.filter((ad) => ad.id !== adId);
  writeStore(store);
  return apiSimulateLatency([...store.ads].sort((a, b) => a.sortOrder - b.sortOrder));
}
