"use client";

interface NumberInputProps {
  label: string;
  value: number;
  suffix: string;
  onChange: (value: number) => void;
}

export function NumberInput({ label, value, suffix, onChange }: NumberInputProps) {
  return (
    <label className="block">
      <span className="text-sm text-slate-300">{label}</span>
      <div className="mt-2 flex items-center rounded-md border border-white/10 bg-white/5">
        <input
          value={value}
          type="number"
          min={0}
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-full rounded-md bg-transparent px-3 py-3 text-white outline-none"
        />
        <span className="px-3 text-sm text-slate-400">{suffix}</span>
      </div>
    </label>
  );
}
