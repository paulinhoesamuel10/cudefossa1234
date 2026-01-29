import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Pencil, Save, X } from "lucide-react";
import { useI18n } from "@/i18n/LanguageContext";

type EditSessionNameProps = {
  currentName: string;
  onSaveName: (newName: string) => void;
};

export function EditSessionName({
  currentName,
  onSaveName,
}: EditSessionNameProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(currentName);
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    setDraft(currentName);
  }, [open, currentName]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="border-white/10"
      >
        <Pencil className="w-4 h-4 mr-2" />
        {t.common.edit}
      </Button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="border-white/10">
          <DrawerHeader className="text-left">
            <DrawerTitle>{t.dialogs.editExerciseTitle}</DrawerTitle>
            <DrawerDescription>{t.dialogs.editExerciseDescription}</DrawerDescription>
          </DrawerHeader>

          <div className="px-4 pb-2 space-y-2">
            <label className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
              {t.dialogs.sessionNameInputLabel}
            </label>
            <input
              className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.placeholders.sessionName}
            />
          </div>

          <DrawerFooter className="border-t border-white/10">
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                className="h-12 rounded-2xl"
              >
                <X className="w-4 h-4 mr-2" />
                {t.common.cancel}
              </Button>
              <Button
                onClick={() => {
                  const name = draft.trim();
                  if (name) onSaveName(name);
                  setOpen(false);
                }}
                className="h-12 rounded-2xl btn-primary"
              >
                <Save className="w-4 h-4 mr-2" />
                {t.common.save}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
