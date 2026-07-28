import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import type { PropsWithChildren } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type ModalSize = "md" | "lg" | "xl" | "2xl";

type ModalProps = PropsWithChildren<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: ModalSize;
}>;

const sizeClasses: Record<ModalSize, string> = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  "2xl": "max-w-5xl",
};

export const Modal = ({ isOpen, onClose, title, description, children, size = "md" }: ModalProps) => {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-[#0a0a0a66]" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className={cn("w-full rounded-2xl bg-white shadow-xl", sizeClasses[size])}>
          <div className="flex items-start justify-between border-b border-[#edf1fb] px-6 py-4">
            <div>
              <DialogTitle className="text-lg font-semibold text-[var(--color-tertiary)]">{title}</DialogTitle>
              {description ? <p className="mt-0.5 text-sm text-[#5e6a86]">{description}</p> : null}
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close modal">
              <X size={16} />
            </Button>
          </div>
          <div className="px-6 py-5">{children}</div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};
