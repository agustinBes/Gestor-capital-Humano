"use client"

type Props = {
  columnas: string[];
  datos: (string | number)[][];
  mensajeVacio?: string;
  onRowClick?: (index: number) => void;
  seleccionados?: number[];
};

export default function Tabla({
  columnas,
  datos,
  mensajeVacio,
  onRowClick,
  seleccionados = [],
}: Props) {
  return (
    <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
        <thead>
            <tr>
                {columnas.map((columna, index) => (
            <th
              key={index}
              style={{
                border: "1px solid #1E2A1C",
                padding: "10px",
                background: "#0066ff",
                textAlign: "left",
                color: "white"
              }}
            >
              {columna}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {datos.length === 0 && mensajeVacio ? (
          <tr>
            <td
              colSpan={columnas.length}
              style={{
                border: "1px solid #1E2A1C",
                padding: "0.75rem 1rem",
                background: "#EFF6FF",
                color: "#1E3A8A",
              }}
            >
              <div role="status" style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M12 11v5m0-8h.01"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span>{mensajeVacio}</span>
              </div>
            </td>
          </tr>
        ) : (
          datos.map((fila, i) => (
            <tr
              key={i}
              onClick={() => onRowClick && onRowClick(i)}
              style={{
                background: seleccionados.includes(i) ? "#b5e8ea6e" : "white",
                cursor: onRowClick ? "pointer" : "default",
              }}
            >
              {fila.map((celda, j) => (
                <td
                  key={j}
                  style={{
                    border: "1px solid #1E2A1C",
                    padding: "10px",
                  }}
                >
                  {celda}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}