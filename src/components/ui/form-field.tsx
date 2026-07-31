"use client";

import * as React from "react";
import { useFormContext, type FieldError, type FieldValues, type Path } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";

export interface FormFieldProps<TFieldValues extends FieldValues = FieldValues> {
  name: Path<TFieldValues>;
  label?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Label + control + error message, wired to `react-hook-form`'s
 * `useFormContext` — reads `formState.errors[name]`. The control itself
 * (an `<Input>`, `<Textarea>`, `<SimpleSelect>`, ...) is passed as
 * `children` and registered by the caller via `register()`/`Controller`.
 */
export function FormField<TFieldValues extends FieldValues = FieldValues>({
  name,
  label,
  description,
  className,
  children,
}: FormFieldProps<TFieldValues>) {
  const {
    formState: { errors },
  } = useFormContext<TFieldValues>();

  const error = errors[name] as FieldError | undefined;
  const errorId = `${name}-error`;
  const descriptionId = `${name}-description`;

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <Label htmlFor={name}>
          {label}
        </Label>
      ) : null}
      {React.isValidElement(children)
        ? React.cloneElement(
            children as React.ReactElement<{
              id?: string;
              "aria-invalid"?: boolean;
              "aria-describedby"?: string;
            }>,
            {
              id: name,
              "aria-invalid": !!error,
              "aria-describedby": error ? errorId : description ? descriptionId : undefined,
            },
          )
        : children}
      {description && !error ? (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error.message ?? "Invalid value"}
        </p>
      ) : null}
    </div>
  );
}
