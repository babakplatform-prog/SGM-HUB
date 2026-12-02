import type {AppNotification} from '../types';
import {apiPost, readStore, writeStore} from './apiClient';

export type PushPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getPushPermissionState(): PushPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestPushPermission(): Promise<PushPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function triggerBrowserPushNotification(params: {
  title: string;
  body: string;
  tag?: string;
  url?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 600)),
      ]);
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(params.title, {
          body: params.body,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag: params.tag || `sgm-push-${Date.now()}`,
          data: {url: params.url || '/'},
        });
        return true;
      }
    }
    new Notification(params.title, {
      body: params.body,
      icon: '/icon.svg',
      tag: params.tag || `sgm-push-${Date.now()}`,
    });
    return true;
  } catch {
    return false;
  }
}

export async function listNotifications(filter?: {
  role?: AppNotification['recipientRole'];
  groupId?: string;
  membershipId?: string;
}): Promise<AppNotification[]> {
  const store = readStore();
  const list = store.notifications || [];
  return list.filter((n) => {
    if (filter?.role && n.recipientRole !== 'all' && n.recipientRole !== filter.role) {
      return false;
    }
    if (filter?.groupId && n.groupId && n.groupId !== filter.groupId) {
      return false;
    }
    if (filter?.membershipId && n.membershipId && n.membershipId !== filter.membershipId) {
      return false;
    }
    return true;
  });
}

export async function pushNotificationRecord(input: {
  recipientRole: AppNotification['recipientRole'];
  groupId?: string;
  membershipId?: string;
  title: string;
  body: string;
  category?: AppNotification['category'];
  triggerBrowserPush?: boolean;
}): Promise<AppNotification> {
  const res = await apiPost<{notification: AppNotification}>('/api/notifications', input);
  const store = readStore();
  store.notifications = [res.notification, ...(store.notifications || [])];
  writeStore(store);
  if (input.triggerBrowserPush !== false) {
    await triggerBrowserPushNotification({
      title: res.notification.title,
      body: res.notification.body,
      tag: res.notification.id,
    });
  }
  return res.notification;
}

export async function markNotificationRead(opts: {
  id?: string;
  groupId?: string;
}): Promise<AppNotification[]> {
  const res = await apiPost<{notifications: AppNotification[]}>('/api/notifications/read', opts);
  const store = readStore();
  store.notifications = res.notifications;
  writeStore(store);
  return res.notifications;
}
