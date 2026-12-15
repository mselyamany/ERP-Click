import React, { useEffect, useState } from 'react';

interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> {
  value: number | string;
  onChange: (value: number) => void;
  min?: number | string;
  max?: number | string;
  integerOnly?: boolean;
  allowBlank?: boolean;
}

const toBound = (v: number | string | undefined): number | undefined => {
  if (v === undefined || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * Direct-typing numeric input without browser stepper arrows or aggressive re-formatting
 * while typing. Allows clearing the field to empty or typing decimals smoothly.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  min,
  max,
  step: _step,
  integerOnly = false,
  allowBlank = false,
  className = '',
  onFocus,
  onBlur,
  ...rest
}) => {
  const minBound = toBound(min);
  const maxBound = toBound(max);

  const formatPropValue = (v: number | string): string => {
    if (v === '' || v === undefined || v === null) return allowBlank ? '' : '0';
    const num = typeof v === 'number' ? v : parseFloat(String(v));
    return Number.isFinite(num) ? String(num) : allowBlank ? '' : '0';
  };

  const [isFocused, setIsFocused] = useState(false);
  const [text, setText] = useState<string>(() => formatPropValue(value));

  useEffect(() => {
    if (!isFocused) {
      setText(formatPropValue(value));
    }
  }, [value, isFocused]);

  const clampValue = (num: number): number => {
    let next = integerOnly ? Math.trunc(num) : num;
    if (minBound !== undefined && next < minBound) next = minBound;
    if (maxBound !== undefined && next > maxBound) next = maxBound;
    return next;
  };

  const sanitizeInput = (raw: string): string => {
    const allowNegative = minBound === undefined || minBound < 0;
    const s = raw.replace(/[,،\s]/g, '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    // Keep only digits, dot (if not integerOnly), and leading minus (if allowed)
    let out = '';
    let hasDot = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch >= '0' && ch <= '9') {
        out += ch;
      } else if (ch === '.' && !integerOnly && !hasDot) {
        out += '.';
        hasDot = true;
      } else if (ch === '-' && allowNegative && out.length === 0) {
        out += '-';
      }
    }
    return out;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = sanitizeInput(e.target.value);
    setText(cleaned);

    if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') {
      onChange(0);
      return;
    }

    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) {
      let next = integerOnly ? Math.trunc(parsed) : parsed;
      if (maxBound !== undefined && next > maxBound) next = maxBound;
      onChange(next);
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    const current = formatPropValue(value);
    setText(current);
    // Select text on focus so user can type directly to replace '0' or existing value
    const target = e.currentTarget;
    requestAnimationFrame(() => {
      try {
        target.select();
      } catch {
        // ignore selection failure
      }
    });
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (text === '' || text === '-' || text === '.' || text === '-.') {
      const fallback = minBound !== undefined && minBound > 0 ? minBound : 0;
      const clamped = clampValue(fallback);
      onChange(clamped);
      setText(allowBlank && fallback === 0 ? '' : String(clamped));
    } else {
      const parsed = parseFloat(text);
      const clamped = Number.isFinite(parsed) ? clampValue(parsed) : clampValue(0);
      onChange(clamped);
      setText(allowBlank && clamped === 0 ? '' : String(clamped));
    }
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={integerOnly ? 'numeric' : 'decimal'}
      dir="ltr"
      value={text}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={className}
    />
  );
};
