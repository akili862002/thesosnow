import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { EventEmitter } from "events";
import { api } from "@/trpc/react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { capitalize } from "@/lib/text";

const events = new EventEmitter();

export type OpenArgs = {
  victimId: string;
};

export const VictimDetailModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [victimId, setVictimId] = useState<string | null>(null);

  const victimQuery = api.victim.findById.useQuery(
    { id: victimId || "" },
    { enabled: !!victimId }
  );

  useEffect(() => {
    const onOpen = (args: OpenArgs) => {
      setVictimId(args.victimId);
      setOpen(true);
    };
    events.on("open", onOpen);
    events.on("close", () => setOpen(false));
    return () => {
      events.off("open", onOpen);
      events.off("close", () => setOpen(false));
    };
  }, []);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) setVictimId(null);
  };

  const victim = victimQuery.data;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="flex flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Victim Details</SheetTitle>
          <SheetDescription>
            Comprehensive view of the victim's information and interactions.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-hidden mt-6">
          {victimQuery.isLoading ? (
            <div className="flex justify-center p-8 text-muted-foreground">
              Loading details...
            </div>
          ) : !victim ? (
            <div className="flex justify-center p-8 text-muted-foreground">
              Victim not found.
            </div>
          ) : (
            <Tabs defaultValue="info" className="w-full h-full flex flex-col p-2">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="info">Basic Info</TabsTrigger>
                <TabsTrigger value="interactions">Interactions</TabsTrigger>
              </TabsList>

              <TabsContent value="info" className="flex-1 overflow-auto px-4 p-2">
                <ScrollArea className="h-full mt-4 pr-4">
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Full Name</h4>
                      <p className="text-base font-semibold">{victim.fullname}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Phone</h4>
                        <p className="text-sm">{victim.phone || "-"}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Alt. Phone</h4>
                        <p className="text-sm">{victim.phone2 || "-"}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Email</h4>
                      <p className="text-sm">{victim.email || "-"}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Age</h4>
                        <p className="text-sm">{victim.age || "-"}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Gender</h4>
                        <p className="text-sm capitalize">{victim.gender ? capitalize(victim.gender) : "-"}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Address</h4>
                      <p className="text-sm">{victim.addressText || "-"}</p>
                    </div>

                    {victim.locationId && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Location Associated</h4>
                        <p className="text-xs font-mono bg-muted p-2 rounded-md">
                          ID: {victim.locationId}
                        </p>
                      </div>
                    )}

                    {victim.facebookURL && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Facebook URL</h4>
                        <a
                          href={victim.facebookURL}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-blue-500 hover:underline break-all"
                        >
                          {victim.facebookURL}
                        </a>
                      </div>
                    )}

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Notes</h4>
                      <div className="bg-muted/50 p-3 rounded-md text-sm whitespace-pre-wrap min-h-[60px]">
                        {victim.note || <span className="text-muted-foreground italic">No notes provided</span>}
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="interactions" className="flex-1 overflow-auto">
                <ScrollArea className="h-full mt-4 pr-4">
                  <div className="space-y-4">
                    {!victim.conversations || victim.conversations.length === 0 ? (
                      <div className="text-center p-8 text-sm text-muted-foreground bg-muted/30 rounded-lg">
                        No previous interactions recorded.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {victim.conversations.map((conv, idx) => (
                          <div key={idx} className="bg-muted/30 border p-3 rounded-lg text-sm">
                            <div className="font-medium text-xs text-muted-foreground mb-1">Interaction {idx + 1}</div>
                            <p className="whitespace-pre-wrap">{conv}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export const openVictimDetailModal = (args: OpenArgs) => {
  events.emit("open", args);
};
