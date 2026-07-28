import type { ReactNode } from "react";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";
import { cn } from "@/lib/cn";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
};

type TabsProps = {
  items: TabItem[];
};

export const Tabs = ({ items }: TabsProps) => {
  return (
    <TabGroup>
      <TabList className="mb-4 flex flex-wrap gap-2">
        {items.map((item) => (
          <Tab
            key={item.id}
            className={({ selected }) =>
              cn(
                "rounded-lg px-3 py-2 text-sm font-medium",
                selected
                  ? "bg-[var(--color-primary)] text-white"
                  : "bg-[#eef3ff] text-[var(--color-tertiary)]",
              )
            }
          >
            {item.label}
          </Tab>
        ))}
      </TabList>
      <TabPanels>
        {items.map((item) => (
          <TabPanel key={item.id} className="rounded-xl border border-[#dde3f0] bg-white p-4">
            {item.content}
          </TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
};
