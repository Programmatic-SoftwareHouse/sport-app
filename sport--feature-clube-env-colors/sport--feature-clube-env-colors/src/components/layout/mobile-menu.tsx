import { Dialog, DialogBackdrop, DialogPanel } from "@headlessui/react";
import { Sidebar } from "@/components/layout/sidebar";

type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
};

export const MobileMenu = ({ open, onClose }: MobileMenuProps) => {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50 lg:hidden">
      <DialogBackdrop className="fixed inset-0 bg-[#0a0a0a66]" />
      <div className="fixed inset-0 flex">
        <DialogPanel className="h-full">
          <Sidebar onClose={onClose} />
        </DialogPanel>
      </div>
    </Dialog>
  );
};
