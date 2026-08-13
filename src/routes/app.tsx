import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "Bahikhata App" }, { name: "robots", content: "noindex" }] }),
  component: () => <Outlet />,
});
