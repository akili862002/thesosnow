import { DashboardLayout } from "../dashboard.layout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Frame } from "@/components/ui/frame";
import { api } from "@/trpc/react";
import dayjs from "dayjs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ConversationDetailModal } from "./conversation-detail.modal";
import { Spinner } from "@/components/ui/spinner";

export default function ConversationsPage() {
  const conversationsQuery = api.conversation.findMany.useQuery();
  const conversations = conversationsQuery.data || [];

  return (
    <DashboardLayout>
      <div className="p-4 space-y-4 mx-auto max-w-7xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Cuộc hội thoại</h1>
        </div>

        <div className="">
          <Frame>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Trợ lý</TableHead>
                  <TableHead className="text-right">Thời lượng</TableHead>
                  <TableHead className="text-right">Tin nhắn</TableHead>
                  <TableHead className="text-right">Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {conversationsQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="w-full relative h-40">
                      <div className="flex items-center gap-2 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <Spinner />
                        Đang tải...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : conversations.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-8 text-muted-foreground"
                    >
                      Không có cuộc hội thoại nào
                    </TableCell>
                  </TableRow>
                ) : (
                  conversations.map(conversation => (
                    <TableRow
                      key={conversation.conversationId}
                      onClick={() => {
                        ConversationDetailModal.open({
                          conversationId: conversation.conversationId,
                        });
                      }}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-medium">
                        <div>
                          <div>
                            {dayjs(
                              conversation.startTimeUnixSecs * 1000,
                            ).format("MMM D, YYYY, h:mm A")}
                          </div>
                          <div className="text-xs font-normal text-muted-foreground">
                            {conversation.conversationId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{conversation.agentName}</TableCell>
                      <TableCell className="text-right">
                        {conversation.callDurationSecs}s
                      </TableCell>
                      <TableCell className="text-right">
                        {conversation.messageCount}
                      </TableCell>
                      <TableCell className="capitalize text-right">
                        <Badge
                          variant={
                            cn({
                              error: conversation.status === "failed",
                              success: conversation.status === "done",
                              warning: conversation.status === "in-progress",
                              info: conversation.status === "initiated",
                              outline: conversation.status === "processing",
                            }) as any
                          }
                        >
                          {conversation.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Frame>
        </div>
      </div>
      <ConversationDetailModal />
    </DashboardLayout>
  );
}
