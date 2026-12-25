import type { ContentItem, Platform } from '../engine/types';

export const itemLink = (item: Pick<ContentItem, 'id' | 'platform'>): string => `/${item.platform}?item=${encodeURIComponent(item.id)}`;

export const newLink = (platform: Platform, params: { template?: string; topic?: string; date?: string }): string => {
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
  return `/${platform}?${query}`;
};
