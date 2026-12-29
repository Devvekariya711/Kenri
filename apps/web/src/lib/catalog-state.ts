// Loading and view-state rules for the public catalog. Keeping the previous
// results visible (dimmed) during debounced refreshes avoids collapsing the
// program grid to zero height between keystrokes.

export const SKELETON_CARD_COUNT = 6;

export type CatalogResultsView =
  | "skeleton"
  | "empty"
  | "results"
  | "error";

export interface CatalogResultsViewInput {
  loading: boolean;
  cloudError: boolean;
  bundleOnly: boolean;
  resultCount: number;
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
