import React from "react";

export type BrowseFilters = {
  minAge?: number;
  maxAge?: number;
  location?: string;
  skinColor?: string;
  maritalStatus?: string;
  minHeight?: number;
  maxHeight?: number;
  minWeight?: number;
  maxWeight?: number;
};

export default function FiltersBar({
  value,
  onChange,
  onApply,
}: {
  value: BrowseFilters;
  onChange: (v: BrowseFilters) => void;
  onApply: () => void;
}) {
  const set = (k: keyof BrowseFilters, v: any) =>
    onChange({ ...value, [k]: v });

  return (
    <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="flex gap-2">
        <input
          className="input"
          type="number"
          placeholder="Min age"
          value={value.minAge ?? ""}
          onChange={(e) => set("minAge", Number(e.target.value) || undefined)}
        />
        <input
          className="input"
          type="number"
          placeholder="Max age"
          value={value.maxAge ?? ""}
          onChange={(e) => set("maxAge", Number(e.target.value) || undefined)}
        />
      </div>
      <input
        className="input"
        placeholder="Location"
        value={value.location ?? ""}
        onChange={(e) => set("location", e.target.value || undefined)}
      />
      <select
        className="input"
        value={value.skinColor ?? ""}
        onChange={(e) => set("skinColor", e.target.value || undefined)}
      >
        <option value="">Skin color (any)</option>
        <option value="light">Light</option>
        <option value="medium">Medium</option>
        <option value="dark">Dark</option>
        <option value="other">Other</option>
      </select>
      <select
        className="input"
        value={value.maritalStatus ?? ""}
        onChange={(e) => set("maritalStatus", e.target.value || undefined)}
      >
        <option value="">Marital status (any)</option>
        <option value="single">Single</option>
        <option value="married">Married</option>
        <option value="divorced">Divorced</option>
        <option value="widowed">Widowed</option>
        <option value="separated">Separated</option>
        <option value="other">Other</option>
      </select>

      <div className="flex gap-2">
        <input
          className="input"
          type="number"
          placeholder="Min height (cm)"
          value={value.minHeight ?? ""}
          onChange={(e) =>
            set("minHeight", Number(e.target.value) || undefined)
          }
        />
        <input
          className="input"
          type="number"
          placeholder="Max height (cm)"
          value={value.maxHeight ?? ""}
          onChange={(e) =>
            set("maxHeight", Number(e.target.value) || undefined)
          }
        />
      </div>
      <div className="flex gap-2">
        <input
          className="input"
          type="number"
          placeholder="Min weight (kg)"
          value={value.minWeight ?? ""}
          onChange={(e) =>
            set("minWeight", Number(e.target.value) || undefined)
          }
        />
        <input
          className="input"
          type="number"
          placeholder="Max weight (kg)"
          value={value.maxWeight ?? ""}
          onChange={(e) =>
            set("maxWeight", Number(e.target.value) || undefined)
          }
        />
      </div>

      <div className="flex items-center">
        <button className="btn btn-primary w-full" onClick={onApply}>
          Apply filters
        </button>
      </div>
    </div>
  );
}
