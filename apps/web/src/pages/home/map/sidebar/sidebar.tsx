import { useAppContext } from "../../app.context";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { useState } from "react";
import { LocationsTab } from "./locations.tab";
import { MarkerTab } from "./markers.tab";

export const Sidebar: React.FC = () => {
  const { locations, markers, vehicles } = useAppContext();
  const [tab, setTab] = useState<"victims" | "markers" | "vehicles">("victims");

  return (
    <div className="w-full border-r bg-neutral-50 flex flex-col h-[calc(100vh-var(--height-header))] z-10 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
      {/* Header */}
      <div className="px-4 pt-2 flex gap-2 justify-between items-start">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="border-b">
            <TabsList variant="underline">
              <TabsTab value="victims">Nạn nhân ({locations.length})</TabsTab>
              <TabsTab value="markers">
                Điểm đánh dấu ({markers.length})
              </TabsTab>
              {/* <TabsTab value="vehicles">Phương tiện ({vehicles.length})</TabsTab> */}
            </TabsList>
          </div>
        </Tabs>
      </div>
      {tab === "victims" && <LocationsTab />}
      {tab === "markers" && <MarkerTab />}
      {/* {tab === "vehicles" && <VehicleTab />} */}
    </div>
  );
};
