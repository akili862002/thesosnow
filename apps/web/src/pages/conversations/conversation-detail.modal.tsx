import {
  Sheet,
  SheetPopup,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetPanel,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { api, RouterOutputs } from "@/trpc/react";
import { cn } from "@/lib/utils";
import EventEmitter from "events";
import { useState, useEffect, PropsWithChildren } from "react";
import { Loader2Icon, UserIcon, BotIcon } from "lucide-react";
import { TabsTab, TabsList, Tabs, TabsContent } from "@/components/ui/tabs";
import { prettyDate } from "@/lib/dayjs";

type Conversation = RouterOutputs["conversation"]["findById"];

const events = new EventEmitter();

type Args = {
  conversationId: string;
};

export const ConversationDetailModal = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<Args | null>(null);

  const conversationQuery = api.conversation.findById.useQuery(
    { id: args?.conversationId || "" },
    {
      enabled: !!args?.conversationId,
    },
  );

  const conversation = conversationQuery.data;

  useEffect(() => {
    events.on("open", args => {
      setArgs(args);
      setOpen(true);
    });
  }, []);

  const getStatusVariant = (status?: string) => {
    switch (status) {
      case "failed":
        return "error";
      case "done":
        return "success";
      case "in-progress":
        return "warning";
      case "initiated":
        return "info";
      default:
        return "outline";
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetPopup side="right" className="max-w-lg">
        <SheetHeader>
          <SheetTitle>Chi tiết hội thoại</SheetTitle>
          {conversation && (
            <SheetDescription className="flex items-center gap-2">
              <span>{conversation.agentName || "Trợ lý không xác định"}</span>
              <Badge variant={getStatusVariant(conversation.status) as any}>
                {conversation.status}
              </Badge>
            </SheetDescription>
          )}
        </SheetHeader>
        <SheetPanel>
          {/* <div className="h-40"></div> */}
          <div></div>
          {conversationQuery.isFetching ? (
            <div className="flex items-center justify-center py-12">
              <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : conversation ? (
            <div className="space-y-6">
              <Tabs className="">
                <div className="border-b">
                  <TabsList variant="underline">
                    <TabsTab value="summary">Tổng quan</TabsTab>
                    <TabsTab value="transcript">Nội dung</TabsTab>
                  </TabsList>
                </div>
                <TabsContent value="summary">
                  <SummaryTab conversation={conversation} />
                </TabsContent>
                <TabsContent value="transcript">
                  <TranscriptTab conversation={conversation} />
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Không thể tải cuộc hội thoại.
            </p>
          )}
        </SheetPanel>
      </SheetPopup>
    </Sheet>
  );
};

ConversationDetailModal.open = (args: Args) => {
  events.emit("open", args);
};

const SummaryTab: React.FC<
  PropsWithChildren<{ conversation: Conversation }>
> = ({ conversation }) => {
  return (
    <div className="space-y-6 mt-6">
      <section>
        <h3 className="text-sm font-semibold">Tóm tắt</h3>
        <p className="text-sm mt-1">
          {conversation.analysis?.transcriptSummary}
        </p>
      </section>
      <hr className="my-4" />
      <section>
        <h3 className="text-sm font-semibold">Thông tin thu thập</h3>
        <div className="w-full gap-2 p-2 border rounded-md mt-1 divide-y">
          {conversation?.analysis?.dataCollectionResultsList?.map(result => (
            <div className="p-2">
              <div
                key={result.dataCollectionId}
                className="flex items-center gap-2"
              >
                <div className="text-sm">{result.dataCollectionId}:</div>
                <div className="text-sm font-semibold">
                  {(result.value as string) || "-"}
                </div>
              </div>
              <div className="text-xs text-muted-foreground italic">
                {result.rationale}
              </div>
            </div>
          ))}
        </div>
      </section>
      <hr className="my-4" />
      <section>
        <h3 className="text-sm font-semibold">Thời gian</h3>
        <p className="text-sm mt-1">
          {prettyDate(
            new Date(conversation.metadata?.startTimeUnixSecs * 1000),
          )}
        </p>
      </section>
      <hr className="my-4" />
      <section>
        <h3 className="text-sm font-semibold">Thời lượng</h3>
        <p className="text-sm mt-1">
          {conversation.metadata.callDurationSecs} giây
        </p>
      </section>
    </div>
  );
};

const TranscriptTab: React.FC<{ conversation: Conversation }> = ({
  conversation,
}) => {
  return (
    <div className="space-y-3 max-h-[calc(100vh-84px-41px)] overflow-y-auto">
      <h3 className="text-sm font-medium text-muted-foreground">Nội dung hội thoại</h3>
      <div className="space-y-3">
        {conversation.transcript.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Không có tin nhắn trong cuộc hội thoại này.
          </p>
        ) : (
          conversation.transcript.map((entry, index) => (
            <div
              key={index}
              className={cn(
                "flex gap-3",
                entry.role === "user" && "flex-row-reverse",
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  entry.role === "user" ? "border" : "bg-muted",
                )}
              >
                {entry.role === "user" ? (
                  <UserIcon className="h-4 w-4" />
                ) : (
                  <BotIcon className="h-4 w-4" />
                )}
              </div>
              <div
                className={cn(
                  "flex-1 max-w-xs rounded-xl px-3 py-2 text-sm",
                  entry.role === "user" ? "border " : "bg-muted",
                )}
              >
                {entry.message || (
                  <span className="italic text-muted-foreground">
                    Không có nội dung
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
