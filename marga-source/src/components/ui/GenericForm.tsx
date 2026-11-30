import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export interface FieldOption {
  value: string;
  label: string;
}

export interface GenericFormProps<T extends Record<string, any>> {
  /** Initial values for each field */
  initialValues: T;
  /** Human-readable field labels */
  fieldLabels?: Partial<Record<keyof T, string>>;
  /** List of keys that should be rendered as number inputs */
  numberFields?: (keyof T)[];
  /** Options for a select field – key is the field name */
  selectOptions?: Partial<Record<keyof T, FieldOption[]>>;
  /** Radio options – key is the field name */
  radioOptions?: Partial<Record<keyof T, FieldOption[]>>;
  /** Callback invoked with the validated values */
  onSubmit: (values: T) => void;
  /** Validation function – return an error string or null */
  validate?: (values: T) => string | null;
  /** Submit button text */
  submitLabel?: string;
  /** Optional CSS class for the outer form */
  className?: string;
}

export function GenericForm<T extends Record<string, any>>({
  initialValues,
  fieldLabels = {},
  numberFields = [],
  selectOptions = {},
  radioOptions = {},
  onSubmit,
  validate,
  submitLabel = "Submit",
  className,
}: GenericFormProps<T>) {
  const [values, setValues] = React.useState<T>(initialValues);
  const [error, setError] = React.useState<string | null>(null);

  // Sync internal state when initialValues prop changes (e.g. selecting a route to edit)
  React.useEffect(() => {
    setValues(initialValues);
    setError(null);
  }, [initialValues]);

  const handleChange = (field: keyof T, val: any) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (error) setError(null);
  };

  const getLabel = (key: keyof T): string => {
    if (fieldLabels[key]) return fieldLabels[key]!;
    return String(key)
      .replace(/([A-Z])/g, " $1")
      .replace(/_/g, " ")
      .trim();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate) {
      const err = validate(values);
      if (err) {
        setError(err);
        return;
      }
    }
    setError(null);
    onSubmit(values);
  };

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-5", className)}>
      {/* Text & Number Inputs */}
      {Object.keys(initialValues).map((key) => {
        const k = key as keyof T;
        if (selectOptions[k] || radioOptions[k]) return null;

        const isNumber = numberFields.includes(k);

        return (
          <div key={String(k)} className="space-y-1.5">
            <Label htmlFor={String(k)} className="text-sm font-semibold text-foreground capitalize">
              {getLabel(k)}
            </Label>
            <Input
              id={String(k)}
              type={isNumber ? "number" : "text"}
              value={values[k] === undefined || values[k] === null ? "" : String(values[k])}
              onChange={(e) => {
                const rawVal = e.target.value;
                const parsedVal = isNumber ? (rawVal === "" ? "" : Number(rawVal)) : rawVal;
                handleChange(k, parsedVal);
              }}
              placeholder={`Enter ${getLabel(k).toLowerCase()}`}
              className="bg-card text-foreground border-input focus-visible:ring-primary h-11"
            />
          </div>
        );
      })}

      {/* Select Dropdown Inputs */}
      {Object.entries(selectOptions).map(([field, opts]) => {
        const k = field as keyof T;
        const optionsList = opts as FieldOption[] | undefined;
        if (!optionsList) return null;

        return (
          <div key={field} className="space-y-1.5">
            <Label htmlFor={field} className="text-sm font-semibold text-foreground capitalize">
              {getLabel(k)}
            </Label>
            <Select
              value={String(values[k] ?? "")}
              onValueChange={(val) => handleChange(k, val)}
            >
              <SelectTrigger id={field} className="bg-card text-foreground border-input h-11">
                <SelectValue placeholder={`Select ${getLabel(k).toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground">
                {optionsList.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      })}

      {/* Radio Button Groups */}
      {Object.entries(radioOptions).map(([field, opts]) => {
        const k = field as keyof T;
        const optionsList = opts as FieldOption[] | undefined;
        if (!optionsList) return null;

        return (
          <div key={field} className="space-y-2">
            <Label className="text-sm font-semibold text-foreground capitalize">
              {getLabel(k)}
            </Label>
            <RadioGroup
              value={String(values[k] ?? "")}
              onValueChange={(val) => handleChange(k, val)}
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            >
              {optionsList.map((o) => {
                const isSelected = String(values[k]) === o.value;
                return (
                  <label
                    key={o.value}
                    htmlFor={`${field}-${o.value}`}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border p-3 cursor-pointer transition-all text-sm font-medium",
                      isSelected
                        ? "border-primary bg-primary/10 text-primary shadow-xs"
                        : "border-border bg-card text-foreground hover:bg-muted/50"
                    )}
                  >
                    <RadioGroupItem value={o.value} id={`${field}-${o.value}`} />
                    <span>{o.label}</span>
                  </label>
                );
              })}
            </RadioGroup>
          </div>
        );
      })}

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 p-3 rounded-lg animate-in fade-in">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Submit Button */}
      <Button type="submit" size="lg" className="w-full font-semibold shadow-sm cursor-pointer">
        {submitLabel}
      </Button>
    </form>
  );
}
