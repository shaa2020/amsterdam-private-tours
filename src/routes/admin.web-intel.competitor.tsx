import { createFileRoute } from "@tanstack/react-router";
import { CompanyResearchPage } from "@/components/admin/webintel/CompanyResearchPage";
import { BRAND_NAME } from "@/config/site";

export const Route = createFileRoute("/admin/web-intel/competitor")({
  component: () => <CompanyResearchPage kind="competitor" />,
  head: () => ({
    meta: [{ title: `Competitor research · ${BRAND_NAME} admin` }, { name: "robots", content: "noindex" }],
  }),
});
