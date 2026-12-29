import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  SKELETON_CARD_COUNT,
  isRefreshingPreviousResults,
  resolveCatalogResultsView,
  resolveDisplayedFilters,
} from "../src/lib/catalog-state.ts";

const catalogPath = "apps/web/src/app/catalog.tsx";
const cssPath = "apps/web/src/app/globals.css";

test("skeleton count stays between 3 and 6 cards for initial load", () => {
  assert.ok(SKELETON_CARD_COUNT >= 3 && SKELETON_CARD_COUNT <= 6);
});

test("initial load with no previous results shows skeleton cards", () => {
  assert.equal(
    resolveCatalogResultsView({ loading: true, cloudError: false, bundleOnly: false, resultCount: 0 }),
    "skeleton",
  );
  assert.equal(isRefreshingPreviousResults({ loading: true, resultCount: 0 }), false);
});

test("refresh with previous results keeps them visible and marks them refreshing", () => {
  assert.equal(
    resolveCatalogResultsView({ loading: true, cloudError: false, bundleOnly: false, resultCount: 9 }),
    "results",
  );
  assert.equal(isRefreshingPreviousResults({ loading: true, resultCount: 9 }), true);
});

test("retained results and offline fallback stay paired with their original filters during refresh", () => {
  const original = { query: "", region: "Example Region A", category: "Health", checksOnly: false };
  const offline = { query: "", region: "Example Region B", category: "Families", checksOnly: true };
  const next = { query: "housing", region: "", category: "Housing", checksOnly: true };

  assert.deepEqual(
    resolveDisplayedFilters({ result: { programs: [] }, filters: original }, next, offline),
    original,
  );
  assert.deepEqual(
    resolveDisplayedFilters(null, next, offline),
    offline,
  );
  assert.deepEqual(
    resolveDisplayedFilters(null, next, null),
    next,
  );
});

test("settled states render empty, error, or results accurately", () => {
  assert.equal(
    resolveCatalogResultsView({ loading: false, cloudError: false, bundleOnly: false, resultCount: 0 }),
    "empty",
  );
  assert.equal(
    resolveCatalogResultsView({ loading: false, cloudError: true, bundleOnly: false, resultCount: 0 }),
    "error",
  );
  // Offline regional bundle matches remain visible even when the online directory failed.
  assert.equal(
    resolveCatalogResultsView({ loading: false, cloudError: true, bundleOnly: true, resultCount: 2 }),
    "results",
  );
  // While retrying from an offline bundle state, keep those offline cards visible.
  assert.equal(
    resolveCatalogResultsView({ loading: true, cloudError: false, bundleOnly: true, resultCount: 2 }),
    "results",
  );
  assert.equal(isRefreshingPreviousResults({ loading: true, resultCount: 2 }), true);
  assert.equal(
    resolveCatalogResultsView({ loading: false, cloudError: false, bundleOnly: false, resultCount: 4 }),
    "results",
  );
  assert.equal(isRefreshingPreviousResults({ loading: false, resultCount: 4 }), false);
});

test("catalog pairs retained results with original filters, blocks keyboard interaction with inert, retains offline fallback on retry, and sets aria-busy", () => {
  const ui = fs.readFileSync(catalogPath, "utf8");
  const resetBody = ui.match(/function resetResults\(\)\s*\{([\s\S]*?)\n  \}/)?.[1] ?? "";

  assert.ok(resetBody.length > 0, "resetResults() should exist");
  assert.doesNotMatch(resetBody, /setLoadedResult\(null\)/);
  assert.doesNotMatch(resetBody, /setOfflineFilters\(null\)/);
  assert.doesNotMatch(resetBody, /setResult\(null\)/);
  assert.match(ui, /useState<LoadedCatalogResult<ProgramSearchResult> \| null>\(null\)/);
  assert.match(ui, /useState<CatalogFilterSnapshot \| null>\(null\)/);
  assert.match(ui, /resolveDisplayedFilters\(loadedResult, filters, offlineFilters\)/);
  assert.match(ui, /const showOfflineFallback = Boolean\(cloudError \|\| offlineFilters\);/);
  assert.match(ui, /const bundleOnly = Boolean\(showOfflineFallback && displayResult && displayResult\.programs\.length > 0\);/);
  assert.match(ui, /setLoadedResult\(\{ result: page, filters: snapshot \}\);\s+setOfflineFilters\(null\);/);
  assert.match(ui, /setLoadedResult\(\{ result: cached, filters: snapshot \}\);\s+setOfflineFilters\(null\);/);
  assert.match(ui, /setLoadedResult\(null\);\s+setOfflineFilters\(snapshot\);\s+setCloudError\(true\);/);
  assert.match(ui, /CategoryIcon category=\{displayedFilters\.category \|\| program\.category\}/);
  assert.match(ui, /catalogReturnHref\(displayedFilters\)/);
  assert.match(ui, /aria-busy=\{loading\}/);
  assert.match(ui, /resolveCatalogResultsView\(/);
  assert.match(ui, /isRefreshingPreviousResults\(/);
  assert.match(ui, /data-refreshing=\{refreshingResults \? "true" : undefined\}/);
  assert.match(ui, /inert=\{refreshingResults \|\| undefined\}/);
  assert.match(ui, /aria-hidden="true"/);
  assert.match(ui, /SKELETON_CARD_COUNT/);
});

test("skeleton shimmer and refresh dimming respect prefers-reduced-motion", () => {
  const css = fs.readFileSync(cssPath, "utf8");

  assert.match(css, /\.program-grid\[data-refreshing="true"\]/);
  assert.match(css, /\.skeleton-card\b/);
  assert.match(css, /@keyframes skeleton-shimmer\b/);

  const noPrefBlock = css.match(/@media \(prefers-reduced-motion: no-preference\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.match(noPrefBlock, /\.skeleton-block\b[\s\S]*animation:\s*skeleton-shimmer/);
  assert.match(noPrefBlock, /\.program-grid\b[\s\S]*transition:\s*opacity/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*animation:\s*none\s*!important/);
});
