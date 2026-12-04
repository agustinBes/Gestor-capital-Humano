"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Boton from "../../../componentes/boton";
import ConfirmarEliminacion from "@/componentes/confirmar-eliminacion";
import Tabla from "../../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import { playAlertSmooth, preloadAlertAudio } from "@/componentes/alerta-auditiva";
import {
  backendRequest,
  DEFAULT_DELETE_CONSULTOR_ID,
  getBackendSuccessMessage,
  getErrorMessage,
  isPositiveLongIdentifier,
  type CompetenciaDtoSinFactores,
  type PuestoDto,
  type PuestoDtoCreate,
} from "@/lib/backend-api";

type CompetenciaPuestoEditada = {
  idCompetencia: string;
  ponderacion: string;
};

type FormularioPuesto = {
  nombre: string;
  descripcion: string;
  empresa: string;
  caracteristicas: CompetenciaPuestoEditada[];
};

const fieldErrorStyle = {
  margin: "0.35rem 0 0",
  color: "#B91C1C",
  fontSize: "0.875rem",
  fontWeight: 700,
};

function ResultadosPuestos() {
  const searchParams = useSearchParams();
  const codigo = searchParams.get("codigo")?.trim() ?? "";
  const empresa = searchParams.get("empresa")?.trim() ?? "";
  const nombre = searchParams.get("puesto")?.trim() ?? "";
  const [resultado, setResultado] = useState<{
    query: string;
    puestos: PuestoDto[];
    error: string;
    ready: boolean;
  }>({ query: "", puestos: [], error: "", ready: false });
  const [seleccionado, setSeleccionado] = useState<number[]>([]);
  const [puestoAEliminar, setPuestoAEliminar] = useState<PuestoDto | null>(null);
  const [puestoEnEdicion, setPuestoEnEdicion] = useState<PuestoDto | null>(null);
  const [formularioEdicion, setFormularioEdicion] = useState<FormularioPuesto>({
    nombre: "",
    descripcion: "",
    empresa: "",
    caracteristicas: [],
  });
  const [competencias, setCompetencias] = useState<CompetenciaDtoSinFactores[]>([]);
  const [cargandoCompetencias, setCargandoCompetencias] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorMutacion, setErrorMutacion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [erroresEdicion, setErroresEdicion] = useState<Record<string, string>>({});

  useEffect(() => {
    preloadAlertAudio();
    const parametros = new URLSearchParams();
    if (codigo) parametros.set("codigo", codigo);
    if (empresa) parametros.set("empresa", empresa);
    if (nombre) parametros.set("puesto", nombre);
    const query = parametros.toString();
    if (!query) return;

    let activo = true;
    backendRequest<PuestoDto[]>(
      `/puestos/buscar?${query}`
    )
      .then((resultados) => {
        if (activo) {
          setResultado({ query, puestos: resultados, error: "", ready: true });
          setSeleccionado([]);
        }
      })
      .catch((solicitudError: unknown) => {
        if (activo) {
          setResultado({
            query,
            puestos: [],
            error: getErrorMessage(solicitudError),
            ready: true,
          });
        }
      });

    return () => {
      activo = false;
    };
  }, [codigo, empresa, nombre]);

  const parametrosActuales = new URLSearchParams();
  if (codigo) parametrosActuales.set("codigo", codigo);
  if (empresa) parametrosActuales.set("empresa", empresa);
  if (nombre) parametrosActuales.set("puesto", nombre);
  const query = parametrosActuales.toString();
  const cargando = Boolean(query) && (!resultado.ready || resultado.query !== query);
  const resultadoActual = Boolean(query) && resultado.query === query && resultado.ready;
  const puestos = resultadoActual ? resultado.puestos : [];
  const error = resultadoActual ? resultado.error : "";
  const puestosTabla = puestos.map((puesto) => [
    puesto.codigo,
    puesto.nombre,
    puesto.empresa,
  ]);

  const abrirEdicion = async () => {
    const puesto = seleccionado.length > 0 ? puestos[seleccionado[0]] : undefined;
    if (!puesto) return;
    setErrorMutacion("");
    setMensaje("");
    setErroresEdicion({});
    setCargandoCompetencias(true);
    try {
      const catalogo = await backendRequest<CompetenciaDtoSinFactores[]>(
        "/gestionar-competencias/lista"
      );
      setCompetencias(catalogo);
      setPuestoEnEdicion(puesto);
      setFormularioEdicion({
        nombre: puesto.nombre,
        descripcion: puesto.descripcion,
        empresa: puesto.empresa,
        caracteristicas: puesto.caracteristicas.map((caracteristica) => ({
          idCompetencia: String(caracteristica.idCompetencia),
          ponderacion: String(caracteristica.ponderacion),
        })),
      });
    } catch (errorSolicitud: unknown) {
      setErrorMutacion(getErrorMessage(errorSolicitud));
    } finally {
      setCargandoCompetencias(false);
    }
  };

  const guardarModificacion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!puestoEnEdicion) return;

    const nuevosErrores: Record<string, string> = {};
    if (!formularioEdicion.nombre.trim()) {
      nuevosErrores.nombre = "Ingresá el nombre del puesto.";
    } else if (formularioEdicion.nombre.length > 50) {
      nuevosErrores.nombre = "El nombre no puede superar 50 caracteres.";
    }
    if (!formularioEdicion.descripcion.trim()) {
      nuevosErrores.descripcion = "Ingresá la descripción.";
    } else if (
      formularioEdicion.descripcion.trim().length < 30 ||
      formularioEdicion.descripcion.length > 300
    ) {
      nuevosErrores.descripcion = "La descripción debe tener entre 30 y 300 caracteres.";
    }
    if (!formularioEdicion.empresa.trim()) {
      nuevosErrores.empresa = "Ingresá la empresa.";
    } else if (formularioEdicion.empresa.length > 50) {
      nuevosErrores.empresa = "La empresa no puede superar 50 caracteres.";
    }
    if (formularioEdicion.caracteristicas.length < 2) {
      nuevosErrores.caracteristicas = "El puesto debe conservar al menos dos competencias.";
    }

    const caracteristicas: Record<number, number> = {};
    const idsCompetencia = formularioEdicion.caracteristicas.map((item) => item.idCompetencia);
    formularioEdicion.caracteristicas.forEach((item, index) => {
      const idCompetencia = item.idCompetencia;
      const valor = item.ponderacion;
      const ponderacion = Number(valor);
      if (!isPositiveLongIdentifier(idCompetencia)) {
        nuevosErrores[`competencia-${index}`] = "Seleccioná una competencia.";
      } else if (idsCompetencia.filter((id) => id === idCompetencia).length > 1) {
        nuevosErrores[`competencia-${index}`] = "Cada competencia solo puede seleccionarse una vez.";
      }
      if (
        valor.trim() === "" ||
        !Number.isInteger(ponderacion) ||
        ponderacion < 0 ||
        ponderacion > 10
      ) {
        nuevosErrores[`ponderacion-${index}`] = "Ingresá un entero entre 0 y 10.";
      } else if (isPositiveLongIdentifier(idCompetencia)) {
        caracteristicas[Number(idCompetencia)] = ponderacion;
      }
    });

    setErroresEdicion(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      playAlertSmooth();
      return;
    }

    const body: PuestoDtoCreate = {
      codigo: puestoEnEdicion.codigo,
      nombre: formularioEdicion.nombre.trim(),
      descripcion: formularioEdicion.descripcion.trim(),
      empresa: formularioEdicion.empresa.trim(),
      caracteristicas,
    };

    setGuardando(true);
    setErrorMutacion("");
    try {
      const actualizado = await backendRequest<PuestoDto>(
        `/puestos/update/${encodeURIComponent(String(puestoEnEdicion.idPuesto))}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      setResultado((actual) => ({
        ...actual,
        puestos: actual.puestos.map((item) =>
          item.idPuesto === actualizado.idPuesto ? actualizado : item
        ),
      }));
      setSeleccionado([]);
      setPuestoEnEdicion(null);
      setMensaje(`Puesto actualizado: ${actualizado.codigo} — ${actualizado.nombre}.`);
    } catch (errorSolicitud: unknown) {
      setErrorMutacion(getErrorMessage(errorSolicitud));
      playAlertSmooth();
    } finally {
      setGuardando(false);
    }
  };

  const agregarCompetencia = () => {
    setErroresEdicion({});
    setFormularioEdicion((actual) => ({
      ...actual,
      caracteristicas: [
        ...actual.caracteristicas,
        { idCompetencia: "", ponderacion: "" },
      ],
    }));
  };

  const quitarCompetencia = (indice: number) => {
    setErroresEdicion({});
    setFormularioEdicion((actual) => ({
      ...actual,
      caracteristicas:
        actual.caracteristicas.length > 2
          ? actual.caracteristicas.filter((_, index) => index !== indice)
          : actual.caracteristicas,
    }));
  };

  const eliminar = async (puesto: PuestoDto) => {
    const idConsultorLimpio = DEFAULT_DELETE_CONSULTOR_ID;
    const idPuesto = String(puesto.idPuesto);
    if (
      !isPositiveLongIdentifier(idPuesto) ||
      !isPositiveLongIdentifier(idConsultorLimpio)
    ) {
      setErrorMutacion("Los IDs de puesto y consultor deben ser enteros positivos válidos.");
      return;
    }

    setGuardando(true);
    setErrorMutacion("");
    setMensaje("");
    try {
      const respuesta = await backendRequest<unknown>(
        `/puestos/delete/${encodeURIComponent(idPuesto)}/responsable/${encodeURIComponent(idConsultorLimpio)}`,
        { method: "DELETE" }
      );
      setResultado((actual) => ({
        ...actual,
        puestos: actual.puestos.filter((item) => item.idPuesto !== puesto.idPuesto),
      }));
      setSeleccionado([]);
      setMensaje(getBackendSuccessMessage(respuesta));
      setPuestoAEliminar(null);
    } catch (errorSolicitud: unknown) {
      setErrorMutacion(getErrorMessage(errorSolicitud));
    } finally {
      setGuardando(false);
    }
  };

  const solicitarEliminacion = () => {
    const puesto = seleccionado.length > 0 ? puestos[seleccionado[0]] : undefined;
    if (!puesto) return;
    setErrorMutacion("");
    setMensaje("");
    setPuestoAEliminar(puesto);
  };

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
        <h2 style={{ textAlign: "center", fontSize: "2rem" }}>Puestos encontrados</h2>
        {query && (
          <Tabla
            columnas={["Código", "Nombre del puesto", "Empresa"]}
            datos={puestosTabla}
            onRowClick={(index) => setSeleccionado([index])}
            seleccionados={seleccionado}
          />
        )}
        {cargando && <p role="status">Cargando puestos...</p>}
        {error && (
          <FeedbackMessage variant="error">
            No se pudieron cargar los puestos: {error}
          </FeedbackMessage>
        )}
        {!cargando && !error && !query && (
          <FeedbackMessage variant="warning">
            Ingresá al menos un filtro en la pantalla anterior para buscar puestos.
          </FeedbackMessage>
        )}
        {!cargando && !error && query && puestos.length === 0 && (
          <FeedbackMessage variant="warning">
            No hay puestos que coincidan con la búsqueda.
          </FeedbackMessage>
        )}
        {errorMutacion && (
          <FeedbackMessage variant="error">
            No se pudo completar la operación: {errorMutacion}
          </FeedbackMessage>
        )}
        {mensaje && <FeedbackMessage variant="success">{mensaje}</FeedbackMessage>}
        {!cargando && !error && puestos.length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", gap: "1rem", marginTop: "1rem" }}>
            <Boton
              texto="Modificar"
              type="button"
              disabled={seleccionado.length === 0 || guardando || cargandoCompetencias}
              onClick={abrirEdicion}
            />
            <Boton
              texto="Eliminar"
              type="button"
              disabled={seleccionado.length === 0 || guardando}
              onClick={solicitarEliminacion}
            />
          </div>
        )}
      </section>

      {puestoAEliminar && (
        <ConfirmarEliminacion
          tipoEntidad="puesto"
          nombre={puestoAEliminar.nombre}
          error={errorMutacion}
          cargando={guardando}
          onCancelar={() => {
            setPuestoAEliminar(null);
            setErrorMutacion("");
          }}
          onConfirmar={() => void eliminar(puestoAEliminar)}
        />
      )}

      {puestoEnEdicion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-edicion-puesto"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            background: "rgba(0,0,0,0.5)",
          }}
        >
          <section
            style={{
              width: "100%",
              maxWidth: "760px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#F5F5F5",
              borderRadius: "8px",
              padding: "1.5rem",
            }}
          >
            <h2 id="titulo-edicion-puesto" style={{ textAlign: "center" }}>
              Modificar puesto
            </h2>
            <p>
              Código: {puestoEnEdicion.codigo}. El código no se puede modificar.
            </p>
            <form onSubmit={guardarModificacion} noValidate>
              <label style={{ display: "block", margin: "0.75rem 0" }}>
                Nombre
                <input
                  id="nombre-puesto-edicion"
                  value={formularioEdicion.nombre}
                  onChange={(event) =>
                    {
                      setFormularioEdicion((actual) => ({
                        ...actual,
                        nombre: event.target.value,
                      }));
                      setErroresEdicion((actual) => ({ ...actual, nombre: "" }));
                    }
                  }
                  maxLength={50}
                  required
                  aria-invalid={Boolean(erroresEdicion.nombre)}
                  aria-describedby={erroresEdicion.nombre ? "error-nombre-puesto-edicion" : undefined}
                  style={{ width: "100%", padding: "0.6rem" }}
                />
                {erroresEdicion.nombre && (
                  <p id="error-nombre-puesto-edicion" role="alert" style={fieldErrorStyle}>
                    {erroresEdicion.nombre}
                  </p>
                )}
              </label>
              <label style={{ display: "block", margin: "0.75rem 0" }}>
                Descripción
                <textarea
                  id="descripcion-puesto-edicion"
                  value={formularioEdicion.descripcion}
                  onChange={(event) =>
                    {
                      setFormularioEdicion((actual) => ({
                        ...actual,
                        descripcion: event.target.value,
                      }));
                      setErroresEdicion((actual) => ({ ...actual, descripcion: "" }));
                    }
                  }
                  minLength={30}
                  maxLength={300}
                  required
                  rows={4}
                  aria-invalid={Boolean(erroresEdicion.descripcion)}
                  aria-describedby={erroresEdicion.descripcion ? "error-descripcion-puesto-edicion" : undefined}
                  style={{ width: "100%", padding: "0.6rem" }}
                />
                {erroresEdicion.descripcion && (
                  <p id="error-descripcion-puesto-edicion" role="alert" style={fieldErrorStyle}>
                    {erroresEdicion.descripcion}
                  </p>
                )}
              </label>
              <label style={{ display: "block", margin: "0.75rem 0" }}>
                Empresa
                <input
                  id="empresa-puesto-edicion"
                  value={formularioEdicion.empresa}
                  onChange={(event) =>
                    {
                      setFormularioEdicion((actual) => ({
                        ...actual,
                        empresa: event.target.value,
                      }));
                      setErroresEdicion((actual) => ({ ...actual, empresa: "" }));
                    }
                  }
                  maxLength={50}
                  required
                  aria-invalid={Boolean(erroresEdicion.empresa)}
                  aria-describedby={erroresEdicion.empresa ? "error-empresa-puesto-edicion" : undefined}
                  style={{ width: "100%", padding: "0.6rem" }}
                />
                {erroresEdicion.empresa && (
                  <p id="error-empresa-puesto-edicion" role="alert" style={fieldErrorStyle}>
                    {erroresEdicion.empresa}
                  </p>
                )}
              </label>
              <h3>Competencias y ponderaciones</h3>
              {erroresEdicion.caracteristicas && (
                <p role="alert" style={fieldErrorStyle}>{erroresEdicion.caracteristicas}</p>
              )}
              {formularioEdicion.caracteristicas.map((caracteristica, index) => {
                const seleccionadasEnOtrasFilas = new Set(
                  formularioEdicion.caracteristicas
                    .filter((_, otroIndice) => otroIndice !== index)
                    .map((item) => item.idCompetencia)
                    .filter(Boolean)
                );

                return (
                  <div key={index} style={{ display: "flex", gap: "0.75rem", alignItems: "end", margin: "0.75rem 0" }}>
                    <label style={{ flex: 2 }}>
                      Competencia
                      <select
                        id={`competencia-puesto-edicion-${index}`}
                        value={caracteristica.idCompetencia}
                        onChange={(event) =>
                          {
                            setFormularioEdicion((actual) => ({
                              ...actual,
                              caracteristicas: actual.caracteristicas.map((item, otroIndice) =>
                                otroIndice === index
                                  ? { ...item, idCompetencia: event.target.value }
                                  : item
                              ),
                            }));
                            setErroresEdicion((actual) => ({ ...actual, [`competencia-${index}`]: "" }));
                          }
                        }
                        required
                        aria-invalid={Boolean(erroresEdicion[`competencia-${index}`])}
                        aria-describedby={erroresEdicion[`competencia-${index}`] ? `error-competencia-puesto-edicion-${index}` : undefined}
                        style={{ display: "block", width: "100%", padding: "0.6rem" }}
                      >
                        <option value="">Seleccioná una competencia</option>
                        {competencias.map((competencia) => (
                          <option
                            key={competencia.id}
                            value={String(competencia.id)}
                            disabled={seleccionadasEnOtrasFilas.has(String(competencia.id))}
                          >
                            {competencia.nombre}
                          </option>
                        ))}
                      </select>
                      {erroresEdicion[`competencia-${index}`] && (
                        <p id={`error-competencia-puesto-edicion-${index}`} role="alert" style={fieldErrorStyle}>
                          {erroresEdicion[`competencia-${index}`]}
                        </p>
                      )}
                    </label>
                    <label style={{ flex: 1 }}>
                      Ponderación
                      <input
                        id={`ponderacion-puesto-edicion-${index}`}
                        type="number"
                        min="0"
                        max="10"
                        step="1"
                        value={caracteristica.ponderacion}
                        onChange={(event) =>
                          {
                            setFormularioEdicion((actual) => ({
                              ...actual,
                              caracteristicas: actual.caracteristicas.map((item, otroIndice) =>
                                otroIndice === index
                                  ? { ...item, ponderacion: event.target.value }
                                  : item
                              ),
                            }));
                            setErroresEdicion((actual) => ({ ...actual, [`ponderacion-${index}`]: "" }));
                          }
                        }
                        required
                        aria-invalid={Boolean(erroresEdicion[`ponderacion-${index}`])}
                        aria-describedby={erroresEdicion[`ponderacion-${index}`] ? `error-ponderacion-puesto-edicion-${index}` : undefined}
                        style={{ display: "block", width: "100%", padding: "0.6rem" }}
                      />
                      {erroresEdicion[`ponderacion-${index}`] && (
                        <p id={`error-ponderacion-puesto-edicion-${index}`} role="alert" style={fieldErrorStyle}>
                          {erroresEdicion[`ponderacion-${index}`]}
                        </p>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={() => quitarCompetencia(index)}
                      disabled={formularioEdicion.caracteristicas.length <= 2}
                    >
                      Quitar
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={agregarCompetencia}
                disabled={
                  formularioEdicion.caracteristicas.length >= competencias.length
                }
              >
                Agregar competencia
              </button>
              {errorMutacion && (
                <FeedbackMessage variant="error">{errorMutacion}</FeedbackMessage>
              )}
              <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1rem" }}>
                <Boton texto={guardando ? "Guardando..." : "Guardar cambios"} type="submit" disabled={guardando} />
                <Boton texto="Cancelar" type="button" onClick={() => {
                  setPuestoEnEdicion(null);
                  setErroresEdicion({});
                }} disabled={guardando} />
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default function GestionarPuestosResultados() {
  return (
    <Suspense fallback={<p role="status">Cargando búsqueda...</p>}>
      <ResultadosPuestos />
    </Suspense>
  );
}
