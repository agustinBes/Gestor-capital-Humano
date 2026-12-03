"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Boton from "../../../componentes/boton";
import FeedbackMessage from "@/componentes/feedback-message";
import {
  AUTHENTICATED_QUESTIONNAIRE_SESSION_KEY,
  backendRequest,
  getErrorMessage,
  type BloqueDto,
  type CuestionarioDto,
} from "@/lib/backend-api";
import Boton2 from "@/componentes/boton2";

function ResponderBloque() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idCuestionario = searchParams.get("idCuestionario") ?? "";
  const [resultado, setResultado] = useState<{
    id: string;
    cuestionario: CuestionarioDto | null;
    error: string;
    ready: boolean;
  }>({ id: "", cuestionario: null, error: "", ready: false });
  const [respuestas, setRespuestas] = useState<Record<number, number | null>>({});
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState("");

  useEffect(() => {
    let activo = true;
    Promise.resolve()
      .then(() => {
        if (!activo) return;
        setRespuestas({});
        setErrorGuardado("");
        if (!idCuestionario) {
          setResultado({
            id: "",
            cuestionario: null,
            error: "Falta el identificador del cuestionario.",
            ready: true,
          });
          return;
        }

        const datosGuardados = sessionStorage.getItem(
          AUTHENTICATED_QUESTIONNAIRE_SESSION_KEY
        );
        if (!datosGuardados) {
          throw new Error("Volvé a autenticarte para acceder a tu cuestionario.");
        }

        const cuestionario = JSON.parse(datosGuardados) as CuestionarioDto;
        if (
          String(cuestionario.idCuestionario) !== idCuestionario ||
          !Array.isArray(cuestionario.bloques)
        ) {
          throw new Error("La sesión no contiene el cuestionario solicitado. Volvé a autenticarte.");
        }

        setResultado({
          id: idCuestionario,
          cuestionario,
          error: "",
          ready: true,
        });
      })
      .catch((errorSolicitud: unknown) => {
        if (activo) {
          setResultado({
            id: idCuestionario,
            cuestionario: null,
            error: getErrorMessage(errorSolicitud),
            ready: true,
          });
        }
      });

    return () => {
      activo = false;
    };
  }, [idCuestionario]);

  const cargando = Boolean(idCuestionario) && (!resultado.ready || resultado.id !== idCuestionario);
  const cuestionario = cargando ? null : resultado.cuestionario;
  const error = !idCuestionario
    ? "Falta el identificador del cuestionario."
    : cargando
      ? ""
      : resultado.error;
  const bloqueActual: BloqueDto | undefined = cuestionario?.bloques.find(
    (bloque) => !bloque.completado
  );
  const bloquesCompletados =
    cuestionario?.bloques.filter((bloque) => bloque.completado).length ?? 0;
  const totalBloques = cuestionario?.bloques.length ?? 0;
  const indiceBloqueActual = bloqueActual
    ? cuestionario?.bloques.findIndex((bloque) => bloque.numero === bloqueActual.numero) ?? -1
    : -1;
  const esUltimoBloque = indiceBloqueActual === totalBloques - 1;
  const progresoCuestionario = totalBloques === 0
    ? 0
    : Math.round(
        ((bloqueActual ? indiceBloqueActual + 1 : bloquesCompletados) / totalBloques) * 100
      );
  const obtenerOpcionSeleccionada = (
    idPregunta: number,
    opcionOriginal: number | null,
    opciones: { fila: number }[]
  ): number | null => {
    const opcion = Object.prototype.hasOwnProperty.call(respuestas, idPregunta)
      ? respuestas[idPregunta]
      : opcionOriginal;
    return opcion !== null && opcion !== undefined && opciones.some((item) => item.fila === opcion)
      ? opcion
      : null;
  };
  const respuestasCompletas = Boolean(
    bloqueActual &&
      bloqueActual.items.length > 0 &&
      bloqueActual.items.every((item) => {
        const opcionSeleccionada = obtenerOpcionSeleccionada(
          item.idPregunta,
          item.opcionSeleccionada,
          item.opciones
        );
        return opcionSeleccionada !== null;
      })
  );

  const guardarBloque = async () => {
    if (!cuestionario || !bloqueActual) return;
    const items: { idpregunta: number; NroBloque: number; opcion: number }[] = [];

    for (const item of bloqueActual.items) {
      const opcion = obtenerOpcionSeleccionada(
        item.idPregunta,
        item.opcionSeleccionada,
        item.opciones
      );
      if (opcion === null) {
        setErrorGuardado("Respondé todas las preguntas del bloque antes de continuar.");
        return;
      }
      items.push({
        idpregunta: item.idPregunta,
        NroBloque: bloqueActual.numero,
        opcion,
      });
    }

    setGuardando(true);
    setErrorGuardado("");
    try {
      const actualizado = await backendRequest<CuestionarioDto>(
        `/cuestionario/${encodeURIComponent(idCuestionario)}/editar`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id_candidato: cuestionario.idCandidato,
            id_puesto: cuestionario.idPuesto,
            items,
          }),
        }
      );
      setResultado({
        id: idCuestionario,
        cuestionario: actualizado,
        error: "",
        ready: true,
      });
      setRespuestas({});
      setErrorGuardado("");

      const quedanPendientes = actualizado.bloques.some((bloque) => !bloque.completado);
      if (quedanPendientes) {
        sessionStorage.setItem(
          AUTHENTICATED_QUESTIONNAIRE_SESSION_KEY,
          JSON.stringify(actualizado)
        );
      } else {
        sessionStorage.removeItem(AUTHENTICATED_QUESTIONNAIRE_SESSION_KEY);
      }
    } catch (errorSolicitud: unknown) {
      setErrorGuardado(getErrorMessage(errorSolicitud));
    } finally {
      setGuardando(false);
    }
  };

  const salir = () => {
    sessionStorage.removeItem(AUTHENTICATED_QUESTIONNAIRE_SESSION_KEY);
    router.replace("/completar-cuestionario");
  };

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 1rem" }}>
      <section
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          padding: "1rem",
        }}
      >
        <h2 style={{ textAlign: "center", fontSize: "2rem" }}>Cuestionario de candidato</h2>
        {cargando && <p role="status">Cargando cuestionario...</p>}
        {error && (
          <FeedbackMessage variant="error">
            No se pudo cargar el cuestionario: {error}
          </FeedbackMessage>
        )}
        {error && (
          <div style={{ display: "flex", justifyContent: "center", margin: "1rem" }}>
            <Boton
              texto="Salir"
              onClick={salir}
            />
          </div>
        )}

        {cuestionario && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              margin: "1rem 0",
            }}
          >
            <div
              role="progressbar"
              aria-label="Progreso del cuestionario"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progresoCuestionario}
              aria-valuetext={`${progresoCuestionario}% completado`}
              style={{
                flex: 1,
                height: "1rem",
                overflow: "hidden",
                border: "1px solid #93C5FD",
                borderRadius: "999px",
                background: "#DBEAFE",
              }}
            >
              <div
                style={{
                  width: `${progresoCuestionario}%`,
                  height: "100%",
                  borderRadius: "999px",
                  background: "linear-gradient(90deg, #93C5FD 0%, #3B82F6 55%, #1D4ED8 100%)",
                  transition: "width 250ms ease",
                }}
              />
            </div>
            <strong style={{ minWidth: "3.5rem", textAlign: "right", color: "#1D4ED8" }}>
              {progresoCuestionario}%
            </strong>
          </div>
        )}

        {cuestionario && !bloqueActual && (
          <>
            <FeedbackMessage variant="success">
              Todos los bloques de este cuestionario están completos.
            </FeedbackMessage>
            <div style={{ display: "flex", justifyContent: "center", margin: "1rem" }}>
              <Boton
                texto="Salir"
                onClick={salir}
              />
            </div>
          </>
        )}

        {cuestionario && bloqueActual && (
          <>
            <p>
              Cuestionario {cuestionario.idCuestionario} — candidato {cuestionario.idCandidato} —
              puesto {cuestionario.idPuesto}
            </p>
            {bloqueActual.items.map((item) => (
              <fieldset
                key={item.idPregunta}
                style={{ border: "1px solid #1E2A1C", margin: "1rem 0", padding: "1rem" }}
              >
                <legend>{item.titulo}</legend>
                <p>{item.pregunta}</p>
                {item.descripcion && <p>{item.descripcion}</p>}
                <label
                  htmlFor={`pregunta-${item.idPregunta}`}
                  style={{ display: "block", margin: "0.5rem 0" }}
                >
                  Seleccioná una respuesta:
                </label>
                <select
                  id={`pregunta-${item.idPregunta}`}
                  value={
                    obtenerOpcionSeleccionada(
                      item.idPregunta,
                      item.opcionSeleccionada,
                      item.opciones
                    ) ?? ""
                  }
                  onChange={(event) => {
                    setRespuestas((actuales) => ({
                      ...actuales,
                      [item.idPregunta]:
                        event.target.value === "" ? null : Number(event.target.value),
                    }));
                    setErrorGuardado("");
                  }}
                  style={{ padding: "0.5rem", minWidth: "260px", maxWidth: "100%" }}
                >
                  <option value="">
                    Seleccione una opción
                  </option>
                  {item.opciones.map((opcion) => (
                    <option key={opcion.fila} value={opcion.fila}>
                      {opcion.descripcion}
                    </option>
                  ))}
                </select>
              </fieldset>
            ))}
            {errorGuardado && (
              <FeedbackMessage variant="error">{errorGuardado}</FeedbackMessage>
            )}
            <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", margin: "1rem" }}>
                <Boton2 
              color="red"
              texto="Salir"
               onClick={salir} 
               disabled={guardando} />
              <Boton
                texto={guardando ? "Guardando..." : esUltimoBloque ? "Finalizar" : "Siguiente"}
                onClick={guardarBloque}
                disabled={guardando || !respuestasCompletas}
              />
           
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function CompletarCuestionarioPagina2() {
  return (
    <Suspense fallback={<p role="status">Cargando cuestionario...</p>}>
      <ResponderBloque />
    </Suspense>
  );
}
