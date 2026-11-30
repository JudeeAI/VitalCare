"use client";

import dynamic from "next/dynamic";

// The existing authenticated workspace relies on browser storage and React Router.
// Keep it client-rendered while Next owns routing, APIs, builds, and deployment.
const ExistingApp = dynamic(() => import("../frontend/src/App.jsx"), { ssr: false });

export default function VitalCareShell() {
  return <ExistingApp />;
}
