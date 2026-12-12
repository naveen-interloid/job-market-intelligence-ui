type TableSearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
};

function TableSearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: TableSearchInputProps) {
  return (
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className="h-10 w-full min-w-0 rounded-xl border border-border bg-card/80 px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 sm:w-64"
    />
  );
}

export default TableSearchInput;
