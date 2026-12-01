import "./portal-backdrop.css";

/**
 * Branded background for the user portal pages, built on the public landing page design.
 * Place it as the first child of a root element that has the `pb-shell` class.
 */
export function PortalBackdrop() {
  return (
    <div className="pb-bg" aria-hidden="true">
      <div className="pb-layer pb-stars" />
      <div className="pb-layer pb-glow" />
      <div className="pb-layer pb-glow2" />
      <div className="pb-layer pb-beam" />
      <div className="pb-layer pb-floor">
        <i />
      </div>
      <div className="pb-layer pb-grain" />
      <div className="pb-layer pb-vignette" />
    </div>
  );
}
