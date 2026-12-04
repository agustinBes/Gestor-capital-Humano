"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Boton from "../../../../componentes/boton";
import Tabla from "../../../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import {
  getBackendErrorMessage,
  getErrorMessage,
  type EvaluadosDto,
} from "@/lib/backend-api";

const suscribirHidratacion = () => () => {};
const obtenerEstadoCliente = () => true;
const obtenerEstadoServidor = () => false;

function leerEvaluados(): EvaluadosDto[] {
  if (typeof window === "undefined") return [];
  const datos = sessionStorage.getItem("candidatosEvaluadosDto");
  return datos ? (JSON.parse(datos) as EvaluadosDto[]) : [];
}

function leerNombrePuesto(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem("nombrePuestoEvaluacion") ?? "";
}

function nombreArchivoEvaluados(nombrePuesto: string): string {
  const nombreSeguro = nombrePuesto
    .trim()
    .replace(/[^\p{L}\p{N}._-]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return `${nombreSeguro}-candidatos.csv`;
}

function obtenerNombreArchivo(response: Response): string | null {
  const disposition = response.headers.get("Content-Disposition");
  if (!disposition) return null;

  const rfc5987 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (rfc5987?.[1]) {
    return decodeURIComponent(rfc5987[1]);
  }

  const filename = disposition.match(/filename="([^"]+)"/i)
    ?? disposition.match(/filename=([^;]+)/i);
  return filename?.[1]?.trim().replace(/^"|"$/g, "") ?? null;
}

export default function EvaluarCandidatoPagina3() {
  const router = useRouter();
  const hidratado = useSyncExternalStore(
    suscribirHidratacion,
    obtenerEstadoCliente,
    obtenerEstadoServidor
  );
  const [evaluados] = useState(leerEvaluados);
  const [nombrePuesto] = useState(leerNombrePuesto);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [exportado, setExportado] = useState(false);

  useEffect(() => {
    sessionStorage.removeItem("candidatosEvaluadosDto");
    sessionStorage.removeItem("nombrePuestoEvaluacion");
  }, []);

  useEffect(() => {
    if (evaluados.length === 0) return;

    const temporizador = window.setTimeout(() => {
      setMostrarConfirmacion(true);
    }, 2500);

    return () => window.clearTimeout(temporizador);
  }, [evaluados.length]);

  const exportar = async () => {
    setCargando(true);
    setError("");
    try {
      const parametros = new URLSearchParams({ nombrePuesto });
      const response = await fetch(`/api/backend/gestion-cuestionarios/candidatos/export?${parametros.toString()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(evaluados),
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(getBackendErrorMessage(detail));
      }

      const archivo = await response.blob();
      const url = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      enlace.href = url;
      const nombreDevuelto = obtenerNombreArchivo(response);
      enlace.download = nombreDevuelto ?? nombreArchivoEvaluados(nombrePuesto);
      enlace.click();
      URL.revokeObjectURL(url);
      setExportado(true);
      setMostrarConfirmacion(false);
    } catch (errorExportacion: unknown) {
      setError(getErrorMessage(errorExportacion));
    } finally {
      setCargando(false);
    }
  };

  if (!hidratado) return null;

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 1rem" }}>
      <section
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          padding: "1rem",
        }}
      >
        <h2 style={{ textAlign: "center", fontSize: "2rem" }}>
          Candidatos incluidos en la evaluación
        </h2>
        <Tabla
          columnas={["Nombre", "Apellido", "Tipo de documento", "Documento", "Clave de ingreso"]}
          datos={evaluados.map((candidato) => [
            candidato.nombre,
            candidato.apellido,
            candidato["tipoDocumento de Documento"],
            candidato["Numero de Documento"],
            candidato["clave de ingreso"],
          ])}
        />
        {evaluados.length === 0 && (
          <FeedbackMessage variant="warning">
            No hay una respuesta DTO disponible. Generá los cuestionarios desde el paso anterior.
          </FeedbackMessage>
        )}
        {exportado && (
          <FeedbackMessage variant="success">
            Los candidatos se exportaron correctamente.
          </FeedbackMessage>
        )}
      </section>
      {mostrarConfirmacion && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            background: "rgba(0, 0, 0, 0.5)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmar-exportacion-titulo"
            style={{
              width: "min(100%, 480px)",
              border: "2px solid #1E2A1C",
              borderRadius: "8px",
              background: "#F5F5F5",
              padding: "1.5rem",
              textAlign: "center",
            }}
          >
            <h2 id="confirmar-exportacion-titulo">¿Deseás exportar los candidatos?</h2>
            <p>Se descargará un archivo CSV con los candidatos incluidos en la evaluación.</p>
            {error && (
              <FeedbackMessage variant="error">
                No se pudo exportar el archivo: {error}
              </FeedbackMessage>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "1rem",
                marginTop: "1.5rem",
                flexWrap: "wrap",
              }}
            >
              <Boton
                texto={cargando ? "Exportando..." : "Sí, exportar"}
                onClick={exportar}
                disabled={cargando || evaluados.length === 0}
              />
              <Boton
                texto="No, volver al inicio"
                onClick={() => router.push("/")}
                disabled={cargando}
              />
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
