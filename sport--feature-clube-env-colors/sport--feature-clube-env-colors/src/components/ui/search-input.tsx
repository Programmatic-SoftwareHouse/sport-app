import { Search } from "lucide-react";
import { Input, type InputProps } from "@/components/ui/input";

export const SearchInput = ({ className, ...props }: InputProps) => {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7b87a8]" size={16} />
      <Input className={`pl-9 ${className ?? ""}`} {...props} />
    </div>
  );
};
