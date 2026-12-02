import type {AdItem, AdPlacement} from '../types';
import {apiPost, readStore, writeStore} from './apiClient';

export async function listAds(placement?: AdPlacement, activeOnly = false): Promise<AdItem[]> {
  const store = readStore();
  let items = [...store.ads].sort((a, b) => a.sortOrder - b.sortOrder);
  if (placement) {
    items = items.filter((ad) => ad.placement === placement);
  }
  if (activeOnly) {
    items = items.filter((ad) => ad.active);
  }
  return items;
}

export async function saveAd(ad: Omit<AdItem, 'id'> & {id?: string}): Promise<AdItem> {
  const res = await apiPost<{ad: AdItem}>('/api/ads', ad);
  const store = readStore();
  if (ad.id) {
    store.ads = store.ads.map((item) => (item.id === ad.id ? res.ad : item));
  } else {
    store.ads = [...store.ads, res.ad];
  }
  writeStore(store);
  return res.ad;
}

export async function swapAdsOrder(
  adIdA: string,
  adIdB: string,
  swapPlacement = false,
): Promise<AdItem[]> {
  const res = await apiPost<{ads: AdItem[]}>('/api/ads/swap', {
    adIdA,
    adIdB,
    swapPlacement,
  });
  const store = readStore();
  store.ads = res.ads;
  writeStore(store);
  return res.ads;
}

export async function toggleAdStatus(adId: string): Promise<AdItem[]> {
  const res = await apiPost<{ads: AdItem[]}>('/api/ads/toggle', {adId});
  const store = readStore();
  store.ads = res.ads;
  writeStore(store);
  return res.ads;
}

export async function deleteAd(adId: string): Promise<AdItem[]> {
  const res = await apiPost<{ads: AdItem[]}>('/api/ads/delete', {adId});
  const store = readStore();
  store.ads = res.ads;
  writeStore(store);
  return res.ads;
}
