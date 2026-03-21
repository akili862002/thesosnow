import { api } from "@/trpc/react";
import {
  Car,
  Ellipsis,
  Pencil,
  Plus,
  Search,
  Trash,
  Loader2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { useSocket } from "@/context/socket.context";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { useDebounce } from "use-debounce";
import { openVehicleModal, VehicleModal } from "@/modals/vehicle.modal";
import { toastManager } from "@/components/ui/toast";

export const VehicleTab: React.FC = () => {
  const { socket } = useSocket();
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearchValue] = useDebounce(searchValue, 100);

  const vehicleQuery = api.vehicle.findMany.useQuery(
    { search: debouncedSearchValue || undefined },
    { placeholderData: prev => prev || [] },
  );
  const vehicles = vehicleQuery.data || [];

  const deleteMutation = api.vehicle.delete.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Vehicle deleted", type: "success" });
      vehicleQuery.refetch();
    },
    onError: error => {
      toastManager.add({
        title: "Failed to delete vehicle",
        description: error.message,
        type: "error",
      });
    },
  });

  useEffect(() => {
    if (!socket) return;
    socket.on("vehicle:modified", () => {
      vehicleQuery.refetch();
    });
  }, [socket]);

  return (
    <div className="flex-1 overflow-y-auto px-4 space-y-1">
      <div className="flex gap-1 w-full py-4">
        <div className="flex-1 relative">
          <Input
            placeholder="Search vehicles..."
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            className="pl-6"
          />
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          {vehicleQuery.isFetching && (
            <Loader2 className="absolute z-10 right-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground animate-spin" />
          )}
        </div>
        <Button variant="outline" onClick={() => openVehicleModal()}>
          <Plus />
        </Button>
      </div>
      {vehicles.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-3 text-center py-12">
          <Car size={40} className="mb-4 opacity-20" />
          <p className="text-sm">No vehicles added yet.</p>
          <p className="text-xs mt-1 opacity-70">
            Click the + button to add a vehicle.
          </p>
        </div>
      ) : (
        <AnimatePresence initial={false}>
          {vehicles.map(vehicle => (
            <motion.div
              key={vehicle.id}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              <div className="p-2 relative rounded-md border hover:border-neutral-300 bg-white cursor-pointer flex gap-2 items-start">
                {vehicle.image ? (
                  <img
                    src={vehicle.image}
                    alt={vehicle.name || "Vehicle"}
                    className="w-8 h-8 rounded object-cover shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0">
                    <Car className="size-4 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 truncate text-sm">
                    {vehicle.name || "Untitled"}
                  </h3>
                  {vehicle.tags && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {vehicle.tags}
                    </p>
                  )}
                  {vehicle.note && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {vehicle.note}
                    </p>
                  )}
                </div>
                <div className="gap-0.5 shrink-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={<Button variant="ghost" size="icon-sm" />}
                      onClick={e => e.stopPropagation()}
                    >
                      <Ellipsis />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem
                        onClick={() =>
                          openVehicleModal({ vehicleId: vehicle.id })
                        }
                      >
                        <Pencil />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => {
                          if (
                            confirm(
                              "Are you sure you want to delete this vehicle?",
                            )
                          ) {
                            deleteMutation.mutate({ id: vehicle.id });
                          }
                        }}
                      >
                        <Trash />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      )}
      <div className="h-8"></div>
      <VehicleModal />
    </div>
  );
};
