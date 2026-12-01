import type { FormEventHandler, ReactNode } from "react";

type Props = {
  children: ReactNode;
  disabled?: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export default function BarraBusqueda({ children, disabled = false, onSubmit }: Props) {
  return (
    <form className="search-toolbar" onSubmit={onSubmit}>
      <div className="search-toolbar__fields">{children}</div>
      <button className="search-toolbar__button" type="submit" disabled={disabled}>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        Buscar
      </button>
    </form>
  );
}
