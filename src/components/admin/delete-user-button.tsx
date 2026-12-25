"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteUserAction } from "@/lib/actions/admin-users";

/** Founder-only (rendered on /admin). Confirms before permanently deleting. */
export function DeleteUserButton({
  userId,
  name,
  email,
  disabled,
}: {
  userId: string;
  name: string;
  email: string | null;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    setDeleting(true);
    const result = await deleteUserAction(userId);
    setDeleting(false);
    if (!result.ok) {
      toast.error("Couldn't delete user", { description: result.error });
      return;
    }
    toast.success(`Deleted ${email ?? name}`);
    setOpen(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${name}`}
            disabled={disabled}
            title={disabled ? "You can't delete your own account" : "Delete user"}
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {name}?</DialogTitle>
          <DialogDescription>
            This permanently deletes {email ?? "this account"} and cannot be undone. Their work
            items, ideas, initiatives and workspaces are handed over to the workspace owner
            (or the longest-standing member if there is no other owner). Their comments,
            standups and activity history are deleted. A workspace with no one else in it is
            deleted.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Cancel</Button>} />
          <Button variant="destructive" onClick={confirm} disabled={deleting}>
            {deleting ? "Deleting…" : "Delete user"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
