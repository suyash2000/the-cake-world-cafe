"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Minus, Plus, X } from "lucide-react";
import type { MenuItemDTO, SelectedCustomization } from "@/lib/types";

interface CustomizeModalProps {
  item: MenuItemDTO;
  onClose: () => void;
  onConfirm: (quantity: number, customizations: SelectedCustomization[]) => void;
}

export function CustomizeModal({ item, onClose, onConfirm }: CustomizeModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [selections, setSelections] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const group of item.customizations) {
      if (group.required && group.options.length > 0) {
        initial[group.name] = [group.options[0].label];
      } else {
        initial[group.name] = [];
      }
    }
    return initial;
  });

  const toggleOption = (groupName: string, label: string, multiSelect?: boolean) => {
    setSelections((prev) => {
      const current = prev[groupName] ?? [];
      if (!multiSelect) {
        return { ...prev, [groupName]: [label] };
      }
      if (current.includes(label)) {
        return { ...prev, [groupName]: current.filter((l) => l !== label) };
      }
      return { ...prev, [groupName]: [...current, label] };
    });
  };

  const selectedCustomizations: SelectedCustomization[] = item.customizations
    .map((group) => {
      const chosenLabels = selections[group.name] ?? [];
      const selectedOptions = group.options.filter((o) =>
        chosenLabels.includes(o.label)
      );
      return {
        groupName: group.name,
        selectedOptions,
      };
    })
    .filter((g) => g.selectedOptions.length > 0);

  const extraPerItem = selectedCustomizations.reduce(
    (sum, g) => sum + g.selectedOptions.reduce((s, o) => s + o.priceDeltaInr, 0),
    0
  );
  const totalPrice = (item.priceInr + extraPerItem) * quantity;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-coffee-950/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-cream dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-700 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-coffee-200/70 dark:border-coffee-800 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-caramel-600 dark:text-caramel-300 font-semibold">
              Customize Your Order
            </p>
            <h3 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
              {item.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-coffee-100 dark:hover:bg-coffee-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {item.customizations.length === 0 ? (
            <p className="text-sm text-coffee-600 dark:text-cream-300">
              Prepared fresh to order in our signature Brew &amp; Bliss Café style.
            </p>
          ) : (
            item.customizations.map((group) => (
              <div key={group.id} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm text-coffee-800 dark:text-cream">
                    {group.name}
                  </h4>
                  <span className="text-[11px] text-coffee-500 dark:text-cream-300/70">
                    {group.multiSelect ? "Select any" : "Choose 1"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {group.options.map((opt) => {
                    const checked = (selections[group.name] ?? []).includes(
                      opt.label
                    );
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          toggleOption(group.name, opt.label, group.multiSelect)
                        }
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition ${
                          checked
                            ? "border-coffee-700 bg-coffee-700/10 dark:border-caramel dark:bg-caramel/15"
                            : "border-coffee-200 dark:border-coffee-700 hover:border-caramel"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-md flex items-center justify-center border ${
                              checked
                                ? "bg-coffee-700 border-coffee-700 text-white dark:bg-caramel dark:border-caramel dark:text-coffee-950"
                                : "border-coffee-300 dark:border-coffee-600"
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span className="text-xs font-medium text-coffee-800 dark:text-cream truncate">
                            {opt.label}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-caramel-700 dark:text-caramel-300 shrink-0">
                          {opt.priceDeltaInr > 0 ? `+₹${opt.priceDeltaInr}` : "Included"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-6 py-4 border-t border-coffee-200/70 dark:border-coffee-800 bg-white/80 dark:bg-coffee-950/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 bg-coffee-100 dark:bg-coffee-800 rounded-xl px-3 py-2">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="text-coffee-700 dark:text-cream"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold min-w-[20px] text-center">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="text-coffee-700 dark:text-cream"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onConfirm(quantity, selectedCustomizations)}
            className="flex-1 py-3 px-5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-semibold text-sm shadow-soft transition"
          >
            Add Item · ₹{totalPrice}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
