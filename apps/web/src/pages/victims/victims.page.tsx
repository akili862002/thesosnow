import { useState } from "react";
import { DashboardLayout } from "../dashboard.layout";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Frame } from "@/components/ui/frame";
import { Input } from "@/components/ui/input";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Eye, Pencil, Trash } from "lucide-react";
import { VictimModal, openVictimModal } from "@/modals/victim.modal";
import { VictimDetailModal, openVictimDetailModal } from "@/modals/victim-detail.modal";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toastManager } from "@/components/ui/toast";

export default function VictimsPage() {
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const utils = api.useUtils();

  const victimsQuery = api.victim.findMany.useQuery(
    { search: search || undefined },
    { placeholderData: prev => prev || [] },
  );

  const deleteVictimMutation = api.victim.delete.useMutation({
    onSuccess: () => {
      toastManager.add({
        title: "Victim deleted successfully",
        type: "success",
      });
      utils.victim.findMany.invalidate();
      setDeleteId(null);
    },
    onError: error => {
      toastManager.add({
        title: "Failed to delete victim",
        description: error.message,
        type: "error",
      });
      setDeleteId(null);
    },
  });

  const victims = victimsQuery.data || [];

  return (
    <DashboardLayout>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Victims</h1>
          <div className="flex items-center gap-4">
            <Input
              placeholder="Search by name or phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-64"
            />
            <Button onClick={() => openVictimModal()}>Create Victim</Button>
          </div>
        </div>

        <div className="">
          <Frame>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Tags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {victimsQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : victims.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No victims found
                    </TableCell>
                  </TableRow>
                ) : (
                  victims.map(victim => (
                    <TableRow key={victim.id}>
                      <TableCell className="font-medium">
                        {victim.fullname}
                      </TableCell>
                      <TableCell>{victim.phone || "-"}</TableCell>
                      <TableCell>{victim.email || "-"}</TableCell>
                      <TableCell>{victim.age ?? "-"}</TableCell>
                      <TableCell className="capitalize">
                        {victim.gender || "-"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {victim.addressText || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {victim.tags?.map(tag => (
                            <Badge
                              key={tag.id}
                              variant="secondary"
                              style={{ backgroundColor: tag.color }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex h-1 items-center justify-end">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => openVictimDetailModal({ victimId: victim.id })}
                          >
                            <Eye />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => openVictimModal({ victim })}
                          >
                            <Pencil />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setDeleteId(victim.id)}
                          >
                            <Trash />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Frame>
        </div>
      </div>

      <VictimModal />
      <VictimDetailModal />

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the victim
              record and remove their data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Cancel</Button>} />
            <AlertDialogClose 
              render={
                <Button
                  variant="destructive"
                  onClick={() => deleteId && deleteVictimMutation.mutate({ id: deleteId })}
                  disabled={deleteVictimMutation.isPending}
                >
                  {deleteVictimMutation.isPending ? "Deleting..." : "Delete"}
                </Button>
              }
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
