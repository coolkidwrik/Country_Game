"use client"; // Error boundaries must be Client Components.

/**
 * Last-resort error page, used only if the root layout itself fails. It replaces the layout, so
 * it brings its own <html> and <body> and doesn't rely on the global stylesheet.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          background: "#000",
          color: "#fff",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>Something went wrong · CKWrik&apos;s Globe Quiz</title>
        <h1 style={{ margin: 0 }}>Something went wrong</h1>
        <p style={{ margin: 0, color: "#d4d4d4" }}>Sorry, the site ran into a problem.</p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            border: 0,
            borderRadius: 12,
            padding: "8px 20px",
            fontWeight: 600,
            background: "#0ea5e9",
            color: "#000",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
