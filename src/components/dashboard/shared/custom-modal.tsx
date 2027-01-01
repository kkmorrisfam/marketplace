"use client";

// Provider
import { useModal } from "@/providers/modal-provider";

// UI components
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { DialogTitle } from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

type Props = {
  heading?: string;
  subheading?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  maxWidth?: string;
 // accessibilityTitle: string;  // do this later?
};

const CustomModal = ({
  children,
  defaultOpen = false,
  subheading,
  heading,
  maxWidth,
}: Props) => {
  const { isOpen, setClose } = useModal();

  console.log("CUSTOM MODAL: isOpen = ", isOpen );

  return (
    <Dialog 
      open={isOpen || defaultOpen} 
      onOpenChange={(open)=> {
        console.log("DIALOG: onOpenChange", open);

        if (!open) setClose();
      }}    
      modal={false}
    >
      <DialogContent
        onInteractOutside={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        className={cn(
          "overflow-y-scroll md:max-h-175 md:h-fit h-screen bg-card",
          maxWidth
        )}
      >
        <DialogHeader className="pt-8 text-left">
          {heading ? (
            <DialogTitle className="text-2xl font-bold">{heading}</DialogTitle>
          ) : (
            <DialogTitle className="sr-only">
              Dialog
            </DialogTitle>
          )
        }
          {subheading && 
            <DialogDescription
              className={subheading ? undefined : "sr-only"}
          >
            {subheading || "Complete the information in this dialog."}
          </DialogDescription>}

          {children}
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
};

export default CustomModal;