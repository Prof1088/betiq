"use client";

import * as React from "react";

/**
 * Register the API-Sports web component (<api-sports-widget>) for JSX/TSX.
 * React 19 moved the JSX namespace under `react`, so we augment there.
 */
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "api-sports-widget": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & Record<string, string | number | boolean | undefined>;
    }
  }
}

/**
 * API-Football (API-Sports) embeddable widget.
 *
 * The <api-sports-widget> custom element is inert until its loader script runs,
 * so we render the module script alongside the markup. React 19 hoists
 * <script async src> into <head> and dedupes it; even without hoisting, ES
 * module semantics guarantee the loader executes only once per URL.
 *
 * Widget keys are public by design (they are embedded in client HTML and
 * restricted per-account), so a build-time default here is safe. Override via
 * NEXT_PUBLIC_APISPORTS_WIDGET_KEY to rotate without a code change.
 */
const WIDGET_LOADER_SRC = "https://api-sports.io/widgets/js";
const WIDGET_KEY =
  process.env.NEXT_PUBLIC_APISPORTS_WIDGET_KEY ??
  "d846aadaee555ea2d5b75ab8473af7ae";

export function ApiSportsWidget({
  type = "leagues",
  withConfig = true,
  className,
}: {
  /** Widget view to render, e.g. "leagues", "standings", "fixtures". */
  type?: string;
  /** Render the shared config element (leave true for the first widget on a page). */
  withConfig?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <script type="module" async src={WIDGET_LOADER_SRC} />
      {withConfig && (
        <api-sports-widget
          data-type="config"
          data-key={WIDGET_KEY}
          data-sport="football"
          data-lang="en"
          data-theme="white"
          data-show-errors="true"
        />
      )}
      <api-sports-widget data-type={type} />
    </div>
  );
}
