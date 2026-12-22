import { useCallback, useEffect, useState } from 'react';
import type { ViewId } from '../types';
import { views } from '../data/gta6';
import { isRecord, readJson, writeJson } from '../lib/storage';

export type Filter = 'all' | 'main' | 'optional' | 'missable';
export type Screen = ViewId | 'save';

export interface UiState {
  screen: Screen;
  chapterByView: Partial<Record<ViewId, string>>;
  collapsed: Record<string, true>;
  filter: Filter;
  hideDone: boolean;
  showSpoilers: boolean;
}

const UI_KEY = 'gta6:ui';
const SCREENS: Screen[] = ['story', 'side', 'collect', 'complete', 'save'];
const FILTERS: Filter[] = ['all', 'main', 'optional', 'missable'];

const defaults: UiState = { screen: 'story', chapterByView: {}, collapsed: {}, filter: 'all', hideDone: false, showSpoilers: false };

const isUiState = (v: unknown): v is UiState =>
  isRecord(v) &&
  SCREENS.includes(v.screen as Screen) &&
  FILTERS.includes(v.filter as Filter) &&
  isRecord(v.chapterByView) &&
  isRecord(v.collapsed) &&
  typeof v.hideDone === 'boolean' &&
  typeof v.showSpoilers === 'boolean';

export const useUiState = () => {
  const [ui, setUi] = useState<UiState>(() => readJson(UI_KEY, defaults, isUiState));

  useEffect(() => {
    writeJson(UI_KEY, ui);
  }, [ui]);

  const patch = useCallback((p: Partial<UiState>) => setUi((prev) => ({ ...prev, ...p })), []);

  const toggleCollapsed = useCallback(
    (key: string) =>
      setUi((prev) => {
        const { [key]: was, ...rest } = prev.collapsed;
        return { ...prev, collapsed: was ? rest : { ...rest, [key]: true } };
      }),
    [],
  );

  const setCollapsedMany = useCallback(
    (keys: string[], value: boolean) =>
      setUi((prev) => {
        const collapsed = { ...prev.collapsed };
        for (const key of keys) {
          if (value) collapsed[key] = true;
          else delete collapsed[key];
        }
        return { ...prev, collapsed };
      }),
    [],
  );

  const setChapter = useCallback(
    (view: ViewId, chapterId: string) => setUi((prev) => ({ ...prev, chapterByView: { ...prev.chapterByView, [view]: chapterId } })),
    [],
  );

  const activeChapterId = (view: ViewId) => {
    const chapters = views.find((v) => v.id === view)?.chapters ?? [];
    const stored = ui.chapterByView[view];
    return chapters.some((c) => c.id === stored) ? stored! : chapters[0]?.id;
  };

  return { ui, patch, toggleCollapsed, setCollapsedMany, setChapter, activeChapterId };
};
