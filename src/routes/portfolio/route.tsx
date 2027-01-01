import { createFileRoute, Outlet } from "@tanstack/react-router";

import { Device } from "./-tv/device.tsx";
import "./-tv/tv.css";

export const Route = createFileRoute("/portfolio")({
  head: () => ({ meta: [{ name: "theme-color", content: "#000000" }] }),
  component: () => (
    <Device>
      <Outlet />
    </Device>
  ),
});
