import { useSearchParams } from "react-router";

import { InstallButton } from "@/components/shared/install-button";
import { PageHeader } from "@/components/shared/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuotations } from "@/hooks/use-quotations";

import { CustomerBreakdown } from "./customer-breakdown";
import { ProjectFollowUp } from "./project-follow-up";
import { ProjectPipelineChart } from "./project-pipeline-chart";
import { QuotationAlert } from "./quotation-alert";
import { RecentCustomers } from "./recent-customers";
import { StatCards } from "./stat-cards";

type DashboardTab = "ringkasan" | "proyek" | "pelanggan";

function parseDashboardTab(raw: string | null): DashboardTab {
  if (raw === "proyek" || raw === "pelanggan") return raw;
  return "ringkasan";
}

export function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseDashboardTab(searchParams.get("tab"));

  const { data: quotationsData } = useQuotations();
  const newQuotationCount = (quotationsData?.items ?? []).filter(
    (q) => q.status === "new",
  ).length;

  function switchTab(nextTab: string) {
    const parsed = parseDashboardTab(nextTab);
    if (parsed === activeTab) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (parsed === "ringkasan") next.delete("tab");
        else next.set("tab", parsed);
        if (parsed !== "pelanggan") next.delete("breakdown");
        return next;
      },
      { replace: true },
    );
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan data pelanggan Anda."
        action={<InstallButton />}
      />

      <Tabs value={activeTab} onValueChange={switchTab} className="gap-6">
        <div className="max-w-full overflow-x-auto">
          <TabsList>
            <TabsTrigger value="ringkasan">
              Ringkasan
              {newQuotationCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-yellow-500 px-1 text-[10px] font-semibold text-white">
                  {newQuotationCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="proyek">Proyek</TabsTrigger>
            <TabsTrigger value="pelanggan">Pelanggan</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="ringkasan" className="space-y-6">
          {activeTab === "ringkasan" && (
            <>
              <StatCards />
              <QuotationAlert />
            </>
          )}
        </TabsContent>

        <TabsContent value="proyek" className="space-y-6">
          {activeTab === "proyek" && (
            <>
              <ProjectFollowUp />
              <ProjectPipelineChart />
            </>
          )}
        </TabsContent>

        <TabsContent value="pelanggan" className="space-y-6">
          {activeTab === "pelanggan" && (
            <>
              <CustomerBreakdown />
              <RecentCustomers />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
