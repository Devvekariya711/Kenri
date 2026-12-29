// Loading and view-state rules for the public catalog. Keeping the previous
// results visible (dimmed) during debounced refreshes avoids collapsing the
// program grid to zero height between keystrokes.

export const SKELETON_CARD_COUNT = 6;

export type CatalogResultsView =
  | "skeleton"
  | "empty"
  | "results"
  | "error";

export interface CatalogFilterSnapshot {
  query: string;
  region: string;
  category: string;
  checksOnly: boolean;
}

/**
 * Pairs a catalog response with the filter snapshot that produced it so
 * retained cards, offline bundle merges, category icons, and detail return
 * links stay consistent while a newer filter query is refreshing.
 */
export interface LoadedCatalogResult<TResult> {
  result: TResult;
  filters: CatalogFilterSnapshot;
}

export interface CatalogResultsViewInput {
  loading: boolean;
  cloudError: boolean;
  bundleOnly: boolean;
  resultCount: number;
}

/**
 * Use the filters that produced the currently displayed result when one is
 * retained (online/cached result or offline bundle fallback); otherwise fall
 * back to the active form filters.
 */
export function resolveDisplayedFilters<TResult>(
  loaded: LoadedCatalogResult<TResult> | null,
  currentFilters: CatalogFilterSnapshot,
  offlineFilters: CatalogFilterSnapshot | null = null,
): CatalogFilterSnapshot {
  return loaded?.filters ?? offlineFilters ?? currentFilters;
}

/**
 * Choose what to render below the catalog result count:
 * - While loading with no previous cards on screen, show accessible skeletons.
 * - While loading with previous cards on screen, keep them rendered (dimmed).
 * - On an unrecovered cloud failure (no matching offline bundle), show only the alert.
 * - Otherwise render either the empty panel or the program cards.
 */
export function resolveCatalogResultsView({
  loading,
  cloudError,
  bundleOnly,
  resultCount,
}: CatalogResultsViewInput): CatalogResultsView {
  if (loading) {
    return resultCount > 0 ? "results" : "skeleton";
  }
  if (cloudError && !bundleOnly) {
    return "error";
  }
  if (resultCount === 0) {
    return "empty";
  }
  return "results";
}

/** True when stale results stay visible and dimmed while a newer search runs. */
export function isRefreshingPreviousResults({
  loading,
  resultCount,
}: Pick<CatalogResultsViewInput, "loading" | "resultCount">): boolean {
  return loading && resultCount > 0;
}
