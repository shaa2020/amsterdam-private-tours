import { createFileRoute } from "@tanstack/react-router";
import { InsightResearchPage } from "@/components/admin/webintel/InsightResearchPage";
import { BRAND_NAME } from "@/config/site";

export const Route = createFileRoute("/admin/web-intel/seo")({
  component: () => <InsightResearchPage kind="seo" />,
  head: () => ({
    meta: [{ title: `SEO research · ${BRAND_NAME} admin` }, { name: "robots", content: "noindex" }],
  }),
});
