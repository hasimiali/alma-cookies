"use client";

import { useEffect, useId, useRef, useState } from "react";
import * as Select from "@radix-ui/react-select";
import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import "./dropdown.css";

type Option = { value: string; label: string; keywords?: string };
type Props = {
  label: string;
  options: Option[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
};

function Chevron() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** Alma-styled Radix controls, using the same Select / Popover + Command
 * composition as shadcn. Field names, validation and native form resets remain
 * part of the contract; searchable lists also match optional SKU keywords. */
export function Dropdown({
  label,
  options,
  name,
  value,
  defaultValue = "",
  onValueChange,
  placeholder = "Pilih opsi",
  required,
  disabled,
  searchable,
}: Props) {
  const [localValue, setLocalValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const selected = value ?? localValue;
  const option = options.find((entry) => entry.value === selected);
  function change(next: string) {
    setLocalValue(next);
    onValueChange?.(next);
    setOpen(false);
  }
  useEffect(() => {
    const form = trigger.current?.closest("form");
    const reset = () => {
      setLocalValue(defaultValue);
      setOpen(false);
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);
  if (!searchable)
    return (
      <Select.Root
        name={name}
        value={selected}
        onValueChange={change}
        required={required}
        disabled={disabled}
        open={open}
        onOpenChange={setOpen}
      >
        <Select.Trigger
          ref={trigger}
          className="alma-select-trigger"
          aria-label={label}
        >
          <Select.Value placeholder={placeholder} />
          <Select.Icon>
            <Chevron />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="alma-select-content"
            position="popper"
            sideOffset={6}
            collisionPadding={12}
          >
            <Select.ScrollUpButton className="alma-select-scroll">
              ⌃
            </Select.ScrollUpButton>
            <Select.Viewport className="alma-select-viewport">
              {options.map((entry) => (
                <Select.Item
                  className="alma-select-item"
                  value={entry.value}
                  key={entry.value}
                >
                  <Select.ItemText>{entry.label}</Select.ItemText>
                  <Select.ItemIndicator className="alma-select-check">
                    ✓
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
              {!options.length && (
                <div className="alma-select-empty">Belum ada pilihan.</div>
              )}
            </Select.Viewport>
            <Select.ScrollDownButton className="alma-select-scroll">
              ⌄
            </Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    );
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        ref={trigger}
        className="alma-select-trigger"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        aria-required={required}
        disabled={disabled}
        data-placeholder={!option || undefined}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{option?.label ?? placeholder}</span>
        <Chevron />
      </Popover.Trigger>
      <input
        className="alma-select-validation"
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={selected}
        onChange={() => {}}
        required={required}
        disabled={disabled}
        onInvalid={(event) => {
          event.preventDefault();
          trigger.current?.focus();
          setOpen(true);
        }}
      />
      <Popover.Portal>
        <Popover.Content
          className="alma-select-content alma-combobox-content"
          sideOffset={6}
          collisionPadding={12}
          align="start"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <Command>
            <Command.Input
              placeholder={`Cari ${label.toLowerCase()}…`}
              aria-label={`Cari ${label.toLowerCase()}`}
              className="alma-select-search"
            />
            <Command.List
              id={id}
              className="alma-select-list"
              aria-label={`Pilihan ${label.toLowerCase()}`}
            >
              <Command.Empty className="alma-select-empty">
                Tidak ada pilihan yang cocok.
              </Command.Empty>
              {options.map((entry) => (
                <Command.Item
                  key={entry.value}
                  value={entry.value}
                  keywords={[entry.label, entry.keywords ?? ""]}
                  onSelect={() => change(entry.value)}
                  className="alma-select-item"
                >
                  <span>{entry.label}</span>
                  {selected === entry.value && (
                    <span className="alma-select-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
