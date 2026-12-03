import type { ChangeEvent } from "react";

type Props = {
  label: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  id?: string;
  ariaInvalid?: boolean;
  ariaDescribedby?: string;
};


export default function InputMayus({
  label,
  placeholder,
  value,
  onChange,
  id,
  ariaInvalid,
  ariaDescribedby,
}: Props) {
  return (
    <div>
      <label htmlFor={id} style={{ marginRight: "2px" }}>{label}</label>
      <input
        id={id}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={onChange}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
        style={{
          padding: "2px",
          border: "1px solid #1E2A1C",
          borderRadius: "4px",
          width: "200px",
          background: "#E0E4D3",
        }}
      />
    </div>
  );
}

