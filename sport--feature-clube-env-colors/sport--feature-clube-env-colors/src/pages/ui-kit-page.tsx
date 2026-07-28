import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { RadioGroup } from "@/components/ui/radio-group";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";

export const UIKitPage = () => {
  usePageTitle("UI Kit");
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [radioValue, setRadioValue] = useState("male");
  const [toggleEnabled, setToggleEnabled] = useState(true);
  const [selectValue, setSelectValue] = useState("admin");
  const { pushToast } = useToast();

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-3 text-lg font-semibold text-[var(--color-tertiary)]">Buttons & badges</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="outline" onClick={() => pushToast("Toast preview!", "info")}>
            Toast
          </Button>
          <Badge>Active</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="danger">Alert</Badge>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-[var(--color-tertiary)]">Inputs</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Input placeholder="Name" />
          <SearchInput placeholder="Search players..." />
          <Textarea placeholder="Notes..." className="md:col-span-2" />
          <Select
            value={selectValue}
            onChange={setSelectValue}
            options={[
              { label: "Admin", value: "admin" },
              { label: "Coach", value: "coach" },
              { label: "Manager", value: "manager" },
            ]}
          />
          <div className="flex items-center gap-4">
            <Checkbox label="Send notification" defaultChecked />
            <ToggleSwitch enabled={toggleEnabled} onChange={setToggleEnabled} label="Enabled" />
          </div>
          <RadioGroup
            label="Role group"
            value={radioValue}
            onChange={setRadioValue}
            options={[
              { label: "Male", value: "male" },
              { label: "Female", value: "female" },
              { label: "Mixed", value: "mixed" },
            ]}
          />
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-[var(--color-tertiary)]">Dialogs, tabs, and stats</h2>
        <div className="mb-4 flex gap-2">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Open confirm
          </Button>
        </div>
        <Tabs
          items={[
            { id: "overview", label: "Overview", content: <p className="text-sm text-[#5e6985]">Performance overview content.</p> },
            { id: "activity", label: "Activity", content: <p className="text-sm text-[#5e6985]">Recent activities appear here.</p> },
          ]}
        />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <StatCard title="Registrations" value="1,240" delta="+8%" />
          <StatCard title="Attendance" value="88%" delta="+5%" />
        </div>
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Modal example">
        <p className="text-sm text-[#4f5f7f]">This modal uses Headless UI dialog primitives with custom styling.</p>
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete record?"
        message="This action cannot be undone."
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => setConfirmOpen(false)}
      />
    </div>
  );
};
