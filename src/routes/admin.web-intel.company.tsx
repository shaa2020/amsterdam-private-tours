import { createFileRoute } from "@tanstack/react-router";
import { CompanyResearchPage } from "@/components/admin/webintel/CompanyResearchPage";
import { BRAND_NAME } from "@/config/site";

export const Route = createFileRoute("/admin/web-intel/company")({
  component: () => <CompanyResearchPage kind="company" />,
  head: () => ({
    meta: [{ title: `Company research · ${BRAND_NAME} admin` }, { name: "robots", content: "noindex" }],
  }),
});
