"use client";

import Boton2 from "@/componentes/boton2";
import FeedbackMessage from "@/componentes/feedback-message";

type Props = {
  tipoEntidad: string;
  nombre: string;
  error: string;
  cargando: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
};

export default function ConfirmarEliminacion({
  tipoEntidad,
  nombre,
  error,
  cargando,
  onCancelar,
  onConfirmar,
}: Props) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-confirmar-eliminacion"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1100,
        display: "grid",
        placeItems: "center",
        padding: "1rem",
        background: "rgba(0,0,0,0.5)",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "480px",
          background: "#F5F5F5",
          borderRadius: "8px",
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <h2 id="titulo-confirmar-eliminacion">Confirmar eliminación</h2>
        <p>
          Los datos de {tipoEntidad} <strong>{nombre}</strong> serán eliminados
          del sistema. ¿Deseás continuar?
        </p>
        {error && <FeedbackMessage variant="error">{error}</FeedbackMessage>}
        <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1rem" }}>
          <Boton2
            texto="Cancelar"
            color="#198754"
            onClick={onCancelar}
            disabled={cargando}
          />
          <Boton2
            texto={cargando ? "Eliminando..." : "Eliminar"}
            color="#dc3545"
            onClick={onConfirmar}
            disabled={cargando}
          />
        </div>
      </section>
    </div>
  );
}
