"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Boton from "../../../../componentes/boton";
import Tabla from "../../../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import {
  backendRequest,
  getBackendErrorMessage,
  getErrorMessage,
  getSearchEmptyResultMessage,
  type EvaluacionOrdenMeritoDto,
} from "@/lib/backend-api";
import Boton2 from "@/componentes/boton2";

function EvaluacionesDelPuesto() {
  const searchParams = useSearchParams();
  const idPuesto = searchParams.get("idPuesto") ?? "";
  const [resultado, setResultado] = useState<{
    idPuesto: string;
    evaluaciones: EvaluacionOrdenMeritoDto[];
    error: string;
    mensajeSinResultados: string;
    ready: boolean;
  }>({ idPuesto: "", evaluaciones: [], error: "", mensajeSinResultados: "", ready: false });
  const [seleccionadas, setSeleccionadas] = useState<number[]>([]);
  const [generando, setGenerando] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!idPuesto) return;

    setPdfUrl("");
    let activo = true;
    backendRequest<EvaluacionOrdenMeritoDto[]>(
      `/emitir-orden-merito/emitir-orden-merito/${encodeURIComponent(idPuesto)}`
    )
      .then((resultado) => {
        if (activo) {
          setResultado({
            idPuesto,
            evaluaciones: resultado,
            error: "",
            mensajeSinResultados: "",
            ready: true,
          });
          setSeleccionadas([]);
        }
      })
      .catch((solicitudError: unknown) => {
        if (activo) {
          const mensajeSinResultados = getSearchEmptyResultMessage(solicitudError);
          setResultado({
            idPuesto,
            evaluaciones: [],
            error: mensajeSinResultados ? "" : getErrorMessage(solicitudError),
            mensajeSinResultados: mensajeSinResultados ?? "",
            ready: true,
          });
        }
      });

    return () => {
      activo = false;
    };
  }, [idPuesto]);

  const cargando = Boolean(idPuesto) && (!resultado.ready || resultado.idPuesto !== idPuesto);
  const evaluaciones = cargando ? [] : resultado.evaluaciones;
  const mensajeSinResultados = cargando ? "" : resultado.mensajeSinResultados;
  const error = !idPuesto
    ? "No se recibió el identificador del puesto."
    : cargando
      ? ""
      : resultado.error;

  const emitirOrden = async () => {
    if (!idPuesto || seleccionadas.length === 0) return;

    setGenerando(true);
    try {
      const parametros = new URLSearchParams();
      parametros.set("id", idPuesto);
      seleccionadas.forEach((index) => {
        const evaluacion = evaluaciones[index];
        if (evaluacion) parametros.append("cuestionarios", String(evaluacion.idCuestionario));
      });

      const response = await fetch(
        `/api/backend/emitir-orden-merito/generar-reporte/puesto/${encodeURIComponent(idPuesto)}/export?${parametros.toString()}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(getBackendErrorMessage(detail));
      }

      const archivo = new Blob([await response.blob()], { type: "application/pdf" });
      if (archivo.size === 0) {
        throw new Error("El backend devolvió un PDF vacío.");
      }

      setPdfUrl(URL.createObjectURL(archivo));
      setResultado((actual) => ({ ...actual, error: "" }));
    } catch (solicitudError: unknown) {
      setResultado((actual) => ({
        ...actual,
        error: getErrorMessage(solicitudError),
      }));
    } finally {
      setGenerando(false);
    }
  };

  const descargarOrden = () => {
    if (!pdfUrl) return;

    const enlace = document.createElement("a");
    enlace.href = pdfUrl;
    enlace.download = `orden-merito-${idPuesto}.pdf`;
    enlace.click();
  };

  const seleccionarFila = (index: number) => {
    setSeleccionadas((actuales) =>
      actuales.includes(index)
        ? actuales.filter((seleccionado) => seleccionado !== index)
        : [...actuales, index]
    );
  };
  const agregarTodos = () => {
    const todosLosIndices = evaluaciones.map((_, index) => index);
    setSeleccionadas(todosLosIndices);
    emitirOrden();
  }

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
        <h2 style={{ textAlign: "center", fontSize: "2rem" }}>Evaluaciones del puesto</h2>
        <Tabla
          columnas={["ID del cuestionario", "Candidato", "Fecha", "Estado"]}
          datos={evaluaciones.map((evaluacion) => [
            evaluacion.idCuestionario,
            evaluacion.nombreCandidato,
            evaluacion.fecha,
            evaluacion.estado,
          ])}
          onRowClick={seleccionarFila}
          seleccionados={seleccionadas}
          mensajeVacio={
            !cargando && !error && evaluaciones.length === 0
              ? mensajeSinResultados || "El backend no devolvió evaluaciones para este puesto."
              : undefined
          }
        />
        {cargando && <p role="status">Cargando evaluaciones...</p>}
        {error && <FeedbackMessage variant="error">{error}</FeedbackMessage>}
        <div style={{ display: "flex", justifyContent: "center", margin: "1.5rem" ,gap: "1rem"}}>
          <Boton2
       color="#a02dff"
        texto="agregar Todos"
          onClick={agregarTodos}
          />
          <Boton
            texto={generando ? "Generando reporte..." : "Emitir orden de mérito"}
            onClick={emitirOrden}
            disabled={generando || cargando || seleccionadas.length === 0}
          />
        </div>
        {pdfUrl && (
          <section aria-label="Orden de mérito generada">
            <h3 style={{ textAlign: "center", fontSize: "1.5rem" }}>
              Vista previa de la orden de mérito
            </h3>
            <div style={{ display: "flex", justifyContent: "center", margin: "1rem" }}>
              <Boton texto="Descargar PDF" onClick={descargarOrden} />
            </div>
            <iframe
              src={pdfUrl}
              title="Vista previa del PDF de la orden de mérito"
              style={{
                display: "block",
                width: "100%",
                height: "min(80vh, 900px)",
                border: "1px solid #1E2A1C",
                borderRadius: "6px",
              }}
            />
          </section>
        )}
      </section>
    </main>
  );
}

export default function OrdenMeritoEvaluaciones() {
  return (
    <Suspense fallback={<p role="status">Cargando evaluaciones...</p>}>
      <EvaluacionesDelPuesto />
    </Suspense>
  );
}
