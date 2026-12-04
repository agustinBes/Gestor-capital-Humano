"use client";
import { useEffect, useState, type FormEvent } from "react";
import Boton from "../../componentes/boton";
import ConfirmarEliminacion from "@/componentes/confirmar-eliminacion";
import BotonCancelarOperacion from "@/componentes/boton-cancelar-operacion";
import BarraBusqueda from "@/componentes/barra-busqueda";
import Tabla from "../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import Link from "next/dist/client/link";
import { playAlertSmooth, preloadAlertAudio } from "@/componentes/alerta-auditiva";
import {
  backendRequest,
  DEFAULT_DELETE_CONSULTOR_ID,
  getBackendSuccessMessage,
  getErrorMessage,
  getSearchEmptyResultMessage,
  isPositiveLongIdentifier,
  type OpcionRespuestaDto,
  type PreguntaDto,
  type PreguntaDtoCreate,
} from "@/lib/backend-api";

const fieldErrorStyle = {
  margin: "0.35rem 0 0",
  color: "#B91C1C",
  fontSize: "0.875rem",
  fontWeight: 700,
};

export default function EvaluarCandidato() {
  const [nombrePregunta, setNombrePregunta] = useState("");
  const [factor, setFactor] = useState("");
  const [competencia, setCompetencia] = useState("");

  const [mostrarTablas, setMostrarTablas] = useState(false);
  const [paddingArriba, setPaddingArriba] = useState("17rem");
  const [preguntas, setPreguntas] = useState<PreguntaDto[]>([]);
  const [cargando, setCargando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState("");
  const [mensajeOperacion, setMensajeOperacion] = useState("");
  const [mensajeSinResultados, setMensajeSinResultados] = useState("");

  const [seleccionados, setSeleccionados] = useState<number[]>([]);
  const [preguntaAEliminar, setPreguntaAEliminar] = useState<PreguntaDto | null>(null);
  const [preguntaEnEdicion, setPreguntaEnEdicion] = useState<PreguntaDto | null>(null);
  const [opcionesRespuestaEdicion, setOpcionesRespuestaEdicion] = useState<OpcionRespuestaDto[]>([]);
  const [cargandoOpcionesRespuestaEdicion, setCargandoOpcionesRespuestaEdicion] = useState(true);
  const [errorCatalogoOpcionesEdicion, setErrorCatalogoOpcionesEdicion] = useState("");
  const [formularioEdicion, setFormularioEdicion] = useState({
    titulo: "",
    pregunta: "",
    descripcion: "",
    idOpcionRespuesta: "",
    ponderaciones: {} as Record<number, string>,
  });
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [erroresEdicion, setErroresEdicion] = useState<Record<string, string>>({});
  const [errorSolicitudEdicion, setErrorSolicitudEdicion] = useState("");
  const respuestaSeleccionadaEdicion = opcionesRespuestaEdicion.find(
    (respuesta) => String(respuesta.id) === formularioEdicion.idOpcionRespuesta
  ) ?? (
    preguntaEnEdicion &&
    String(preguntaEnEdicion.respuesta.id) === formularioEdicion.idOpcionRespuesta
      ? preguntaEnEdicion.respuesta
      : undefined
  );

  const seleccionDeFilas = (index: number) => {
    if (seleccionados[0] === index) {
      setSeleccionados([]);
    } else {
      setSeleccionados([index]);
    }
  };

  const handleBuscarPregunta = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hayAlMenosUnCampo =
      nombrePregunta.trim() !== "" ||
      factor.trim() !== "" ||
      competencia.trim() !== "";

    if (!hayAlMenosUnCampo) {
      alert("Debes completar al menos un campo del formulario para buscar una pregunta.");
      setMostrarTablas(false);
      return;
    }

    setMostrarTablas(true);
    setPaddingArriba("1rem");
    setCargando(true);
    setErrorBusqueda("");
    setMensajeOperacion("");
    setMensajeSinResultados("");

    const parametros = new URLSearchParams();
    if (competencia.trim()) parametros.set("competencia", competencia.trim());
    if (factor.trim()) parametros.set("factor", factor.trim());
    if (nombrePregunta.trim()) parametros.set("pregunta", nombrePregunta.trim());

    try {
      const resultado = await backendRequest<PreguntaDto[]>(
        `/gestionar-preguntas/buscar?${parametros.toString()}`
      );
      setPreguntas(resultado);
      setSeleccionados([]);
    } catch (error: unknown) {
      const mensajeNoResultados = getSearchEmptyResultMessage(error);
      if (mensajeNoResultados) {
        setMensajeSinResultados(mensajeNoResultados);
      } else {
        setErrorBusqueda(getErrorMessage(error));
      }
      setPreguntas([]);
      setSeleccionados([]);
    } finally {
      setCargando(false);
      setNombrePregunta("");
      setFactor("");
      setCompetencia("");
    }
  };

  const handleEliminarPregunta = async (pregunta: PreguntaDto) => {
    const idPregunta = String(pregunta.id);
    const idConsultorLimpio = DEFAULT_DELETE_CONSULTOR_ID;
    if (
      !isPositiveLongIdentifier(idPregunta) ||
      !isPositiveLongIdentifier(idConsultorLimpio)
    ) {
      setErrorBusqueda("Los IDs de pregunta y consultor deben ser enteros positivos válidos.");
      return;
    }

    setCargando(true);
    setErrorBusqueda("");
    setMensajeOperacion("");
    try {
      const respuesta = await backendRequest<unknown>(
        `/gestionar-preguntas/delete/${encodeURIComponent(idPregunta)}/responsable/${encodeURIComponent(idConsultorLimpio)}`,
        { method: "DELETE" }
      );
      setPreguntas((actuales) =>
        actuales.filter((actual) => actual.id !== pregunta.id)
      );
      setSeleccionados([]);
      setMensajeOperacion(getBackendSuccessMessage(respuesta));
      setPreguntaAEliminar(null);
    } catch (errorEliminacion: unknown) {
      setErrorBusqueda(getErrorMessage(errorEliminacion));
    } finally {
      setCargando(false);
    }
  };

  const solicitarEliminacionPregunta = () => {
    const pregunta = preguntas[seleccionados[0]];
    if (!pregunta) return;
    setErrorBusqueda("");
    setMensajeOperacion("");
    setPreguntaAEliminar(pregunta);
  };

  const abrirEdicion = () => {
    const pregunta = preguntas[seleccionados[0]];
    if (!pregunta) return;

    const ponderaciones = Object.fromEntries(
      pregunta.respuesta.opciones.map((opcion) => {
        const ponderacion = pregunta.ponderaciones.find(
          (actual) =>
            actual.idOpcionRespuesta === pregunta.respuesta.id &&
            actual.opcion === opcion.fila
        );
        return [opcion.fila, String(ponderacion?.puntaje ?? "")];
      })
    );
    setFormularioEdicion({
      titulo: pregunta.nombre,
      pregunta: pregunta.pregunta,
      descripcion: pregunta.descripcion ?? "",
      idOpcionRespuesta: String(pregunta.respuesta.id),
      ponderaciones,
    });
    setPreguntaEnEdicion(pregunta);
    setErroresEdicion({});
    setErrorSolicitudEdicion("");
  };

  const guardarModificacionPregunta = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!preguntaEnEdicion) return;

    const titulo = formularioEdicion.titulo.trim();
    const textoPregunta = formularioEdicion.pregunta.trim();
    const descripcion = formularioEdicion.descripcion.trim();
    const respuestaSeleccionada = respuestaSeleccionadaEdicion;
    if (!respuestaSeleccionada || respuestaSeleccionada.opciones.length < 2) {
      setErroresEdicion({
        opcionRespuesta: respuestaSeleccionada
          ? "La opción de respuesta seleccionada debe tener al menos dos opciones."
          : "Seleccioná una opción de respuesta.",
      });
      setErrorSolicitudEdicion("");
      playAlertSmooth();
      return;
    }

    const nuevosErrores: Record<string, string> = {};
    if (!titulo) {
      nuevosErrores.titulo = "Falta ingresar el título.";
    } else if (titulo.length > 80) {
      nuevosErrores.titulo = "El título no puede superar 80 caracteres.";
    }
    if (!textoPregunta) {
      nuevosErrores.pregunta = "Falta ingresar la pregunta.";
    } else if (textoPregunta.length > 150) {
      nuevosErrores.pregunta = "La pregunta no puede superar 150 caracteres.";
    }
    if (descripcion.length > 300) {
      nuevosErrores.descripcion = "La descripción no puede superar 300 caracteres.";
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErroresEdicion(nuevosErrores);
      setErrorSolicitudEdicion("");
      playAlertSmooth();
      return;
    }

    const opciones = respuestaSeleccionada.opciones;
    const valoresPonderacion = opciones.map((opcion) =>
      Number(formularioEdicion.ponderaciones[opcion.fila])
    );
    opciones.forEach((opcion, index) => {
      const entrada = formularioEdicion.ponderaciones[opcion.fila];
      const valor = valoresPonderacion[index];
      if (
        entrada === undefined ||
        entrada.trim() === "" ||
        !Number.isInteger(valor) ||
        valor < 0
      ) {
        nuevosErrores[`ponderacion-${opcion.fila}`] =
          "Ingresá una ponderación entera no negativa.";
      }
    });
    if (Object.keys(nuevosErrores).length > 0) {
      setErroresEdicion(nuevosErrores);
      playAlertSmooth();
      return;
    }
    if (valoresPonderacion.reduce((total, valor) => total + valor, 0) !== 10) {
      setErroresEdicion({ ponderaciones: "La suma de las ponderaciones debe ser 10." });
      playAlertSmooth();
      return;
    }

    const body: PreguntaDtoCreate = {
      idFactor: preguntaEnEdicion.factor.id,
      titulo,
      pregunta: textoPregunta,
      descripcion,
      id_opcionRespuesta: respuestaSeleccionada.id,
      ponderaciones: valoresPonderacion,
    };

    setGuardandoEdicion(true);
    setErroresEdicion({});
    setErrorSolicitudEdicion("");
    setErrorBusqueda("");
    setMensajeOperacion("");
    try {
      const actualizada = await backendRequest<PreguntaDto>(
        `/gestionar-preguntas/update/${encodeURIComponent(String(preguntaEnEdicion.id))}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      setPreguntas((actuales) =>
        actuales.map((item) => (item.id === actualizada.id ? actualizada : item))
      );
      setSeleccionados([]);
      setPreguntaEnEdicion(null);
      setMensajeOperacion(`Pregunta modificada: ${actualizada.nombre}.`);
    } catch (errorSolicitud: unknown) {
      setErrorSolicitudEdicion(getErrorMessage(errorSolicitud));
      setErrorBusqueda(getErrorMessage(errorSolicitud));
      playAlertSmooth();
    } finally {
      setGuardandoEdicion(false);
    }
  };

  useEffect(() => {
    preloadAlertAudio();
    let activo = true;
    backendRequest<OpcionRespuestaDto[]>("/opciones-de-respuesta/lista")
      .then((resultado) => {
        if (activo) setOpcionesRespuestaEdicion(resultado);
      })
      .catch((errorSolicitud: unknown) => {
        if (activo) setErrorCatalogoOpcionesEdicion(getErrorMessage(errorSolicitud));
      })
      .finally(() => {
        if (activo) setCargandoOpcionesRespuestaEdicion(false);
      });

    const ajustarPadding = () => {
      if (window.innerWidth < 1400) {
        setPaddingArriba("4rem");
      } else {
        setPaddingArriba("17rem");
      }
    };
    ajustarPadding();
    window.addEventListener("resize", ajustarPadding);
    return () => {
      activo = false;
      window.removeEventListener("resize", ajustarPadding);
    };
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: paddingArriba,
      }}
    >
      <div
        className="flex flex-col flex-1"
        style={{
          display: "flex",
          maxWidth: mostrarTablas ? "1100px" : "800px",
          margin: "2rem auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          alignItems: "center",
          width: "100%",
          paddingBottom: "2rem",
        }}
      >
        <h2 style={{ display: "flex", margin: "1rem auto 0.5rem", fontSize: "2rem" }}>
          <img
            src="/lupa.png"
            alt="Lupa"
            style={{
              width: "30px",
              height: "30px",
              objectFit: "contain",
              marginRight: "0.5rem",
              marginTop: "0.5rem",
            }}
          />
          Buscar pregunta
        </h2>

        <hr
          style={{
            width: "100%",
            border: "none",
            borderTop: "2px solid #1E2A1C",
            margin: "0.5rem 0rem 1.5rem 0rem",
            alignSelf: "stretch",
          }}
        />

        <BarraBusqueda onSubmit={handleBuscarPregunta} disabled={cargando}>
          <label className="search-toolbar__field" htmlFor="filtro-pregunta">
            Pregunta
            <input
              id="filtro-pregunta"
              className="search-toolbar__input"
              placeholder="Nombre de pregunta"
              value={nombrePregunta}
              onChange={(event) => setNombrePregunta(event.target.value)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-factor">
            Factor
            <input
              id="filtro-factor"
              className="search-toolbar__input"
              placeholder="Nombre o código"
              value={factor}
              onChange={(event) => setFactor(event.target.value)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-competencia">
            Competencia
            <input
              id="filtro-competencia"
              className="search-toolbar__input"
              placeholder="Nombre o código"
              value={competencia}
              onChange={(event) => setCompetencia(event.target.value)}
            />
          </label>
        </BarraBusqueda>
        <div style={{ display: "flex", justifyContent: "center", margin: "0.5rem 0 1rem",gap: "0.75rem" }}>
          <BotonCancelarOperacion />

          <Link href="/gestionar-preguntas/dar-alta-pregunta">
            <Boton texto="Nueva pregunta" padding="10px 10px" />
          </Link>
        </div>

        {mostrarTablas && (
          <div style={{ marginTop: "2rem", width: "100%" }}>
            <hr
              style={{
                width: "100%",
                border: "none",
                borderTop: "2px solid #1E2A1C",
                margin: "0.5rem 0rem 1.5rem 0rem",
                alignSelf: "stretch",
              }}
            />
          </div>
        )}

        {mostrarTablas && (
          <div style={{ marginTop: "2rem" }}>
            <div style={{ position: "relative", display: "inline-block" }}>
              <Tabla
                columnas={["Pregunta", "Competencia", "Factor"]}
                datos={preguntas.map((pregunta) => [
                  pregunta.nombre,
                  pregunta.factor.competencia.nombre,
                  pregunta.factor.nombre,
                ])}
                onRowClick={seleccionDeFilas}
                seleccionados={seleccionados}
                mensajeVacio={
                  !cargando && !errorBusqueda && preguntas.length === 0
                    ? mensajeSinResultados || "No hay preguntas que coincidan con los filtros."
                    : undefined
                }
              />
              {errorBusqueda && (
                <FeedbackMessage variant="error">
                  No se pudo completar la operación: {errorBusqueda}
                </FeedbackMessage>
              )}
              {mensajeOperacion && (
                <FeedbackMessage variant="success">{mensajeOperacion}</FeedbackMessage>
              )}

              <div
                style={{
                  display: "flex",
                  gap: "70px",
                  textAlign: "center",
                  margin: "1rem 0",
                  justifyContent: "center",
                }}
              >
                <Boton
                  texto="Eliminar pregunta"
                  onClick={solicitarEliminacionPregunta}
                  padding="10px 10px"
                  disabled={seleccionados.length === 0 || cargando}
                />
                <Boton
                  texto="Modificar pregunta"
                  onClick={abrirEdicion}
                  padding="10px 10px"
                  disabled={seleccionados.length === 0}
                />
              </div>
            </div>
          </div>
        )}

        {mostrarTablas && cargando && <p role="status">Buscando preguntas...</p>}
      </div>

      {preguntaEnEdicion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-edicion-pregunta"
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
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#F5F5F5",
              borderRadius: "8px",
              padding: "1.5rem",
            }}
          >
            <h2 id="titulo-edicion-pregunta" style={{ textAlign: "center" }}>
              Modificar pregunta
            </h2>
            <p>
              Competencia: {preguntaEnEdicion.factor.competencia.nombre} — Factor:{" "}
              {preguntaEnEdicion.factor.nombre}. Estas asociaciones no se pueden modificar.
            </p>
            <p>Opción de respuesta actual: {preguntaEnEdicion.respuesta.nombre}</p>
            <form onSubmit={guardarModificacionPregunta} noValidate>
              <div style={{ margin: "0.75rem 0" }}>
                <label htmlFor="respuesta-edicion" style={{ display: "block" }}>
                  Opción de respuesta
                </label>
                <select
                  id="respuesta-edicion"
                  value={formularioEdicion.idOpcionRespuesta}
                  onChange={(event) => {
                    const idOpcionRespuesta = event.target.value;
                    const respuesta = opcionesRespuestaEdicion.find(
                      (opcion) => String(opcion.id) === idOpcionRespuesta
                    ) ?? (
                      String(preguntaEnEdicion.respuesta.id) === idOpcionRespuesta
                        ? preguntaEnEdicion.respuesta
                        : undefined
                    );
                    setFormularioEdicion((actual) => ({
                      ...actual,
                      idOpcionRespuesta,
                      ponderaciones: Object.fromEntries(
                        (respuesta?.opciones ?? []).map((opcion) => [opcion.fila, ""])
                      ),
                    }));
                    setErroresEdicion((actuales) =>
                      Object.fromEntries(
                        Object.entries(actuales).filter(
                          ([campo]) =>
                            campo !== "opcionRespuesta" &&
                            campo !== "ponderaciones" &&
                            !campo.startsWith("ponderacion-")
                        )
                      )
                    );
                    setErrorSolicitudEdicion("");
                  }}
                  disabled={
                    cargandoOpcionesRespuestaEdicion ||
                    Boolean(errorCatalogoOpcionesEdicion)
                  }
                  required
                  aria-invalid={Boolean(erroresEdicion.opcionRespuesta)}
                  aria-describedby={
                    erroresEdicion.opcionRespuesta
                      ? "error-opcion-respuesta-edicion"
                      : undefined
                  }
                  style={{ width: "100%", padding: "0.6rem" }}
                >
                  <option value="">Seleccionar opción de respuesta</option>
                  {preguntaEnEdicion &&
                    !opcionesRespuestaEdicion.some(
                      (opcion) => opcion.id === preguntaEnEdicion.respuesta.id
                    ) && (
                      <option value={preguntaEnEdicion.respuesta.id}>
                        {preguntaEnEdicion.respuesta.nombre}
                      </option>
                    )}
                  {opcionesRespuestaEdicion.map((opcion) => (
                    <option key={opcion.id} value={opcion.id}>
                      {opcion.nombre}
                    </option>
                  ))}
                </select>
                {cargandoOpcionesRespuestaEdicion && (
                  <p role="status" style={{ margin: "0.35rem 0 0" }}>
                    Cargando opciones de respuesta...
                  </p>
                )}
                {errorCatalogoOpcionesEdicion && (
                  <FeedbackMessage variant="error">
                    No se pudieron cargar las opciones de respuesta: {errorCatalogoOpcionesEdicion}
                  </FeedbackMessage>
                )}
                {erroresEdicion.opcionRespuesta && (
                  <p
                    id="error-opcion-respuesta-edicion"
                    role="alert"
                    style={fieldErrorStyle}
                  >
                    {erroresEdicion.opcionRespuesta}
                  </p>
                )}
              </div>
              <div style={{ margin: "0.75rem 0" }}>
                <label htmlFor="titulo-edicion" style={{ display: "block" }}>
                  Título
                </label>
                <input
                  id="titulo-edicion"
                  value={formularioEdicion.titulo}
                  onChange={(event) => {
                    setFormularioEdicion((actual) => ({
                      ...actual,
                      titulo: event.target.value,
                    }));
                    setErroresEdicion((actuales) => ({ ...actuales, titulo: "" }));
                    setErrorSolicitudEdicion("");
                  }}
                  maxLength={80}
                  required
                  aria-invalid={Boolean(erroresEdicion.titulo)}
                  aria-describedby={erroresEdicion.titulo ? "error-titulo-edicion" : undefined}
                  style={{ width: "100%", padding: "0.6rem" }}
                />
                {erroresEdicion.titulo && (
                  <p id="error-titulo-edicion" role="alert" style={fieldErrorStyle}>
                    {erroresEdicion.titulo}
                  </p>
                )}
              </div>
              <div style={{ margin: "0.75rem 0" }}>
                <label htmlFor="pregunta-edicion" style={{ display: "block" }}>
                  Pregunta
                </label>
                <textarea
                  id="pregunta-edicion"
                  value={formularioEdicion.pregunta}
                  onChange={(event) => {
                    setFormularioEdicion((actual) => ({
                      ...actual,
                      pregunta: event.target.value,
                    }));
                    setErroresEdicion((actuales) => ({ ...actuales, pregunta: "" }));
                    setErrorSolicitudEdicion("");
                  }}
                  maxLength={150}
                  required
                  aria-invalid={Boolean(erroresEdicion.pregunta)}
                  aria-describedby={erroresEdicion.pregunta ? "error-pregunta-edicion" : undefined}
                  rows={3}
                  style={{ width: "100%", padding: "0.6rem" }}
                />
                {erroresEdicion.pregunta && (
                  <p id="error-pregunta-edicion" role="alert" style={fieldErrorStyle}>
                    {erroresEdicion.pregunta}
                  </p>
                )}
              </div>
              <div style={{ margin: "0.75rem 0" }}>
                <label htmlFor="descripcion-edicion" style={{ display: "block" }}>
                  Descripción (opcional)
                </label>
                <textarea
                  id="descripcion-edicion"
                  value={formularioEdicion.descripcion}
                  onChange={(event) => {
                    setFormularioEdicion((actual) => ({
                      ...actual,
                      descripcion: event.target.value,
                    }));
                    setErroresEdicion((actuales) => ({ ...actuales, descripcion: "" }));
                    setErrorSolicitudEdicion("");
                  }}
                  maxLength={300}
                  rows={3}
                  aria-invalid={Boolean(erroresEdicion.descripcion)}
                  aria-describedby={erroresEdicion.descripcion ? "error-descripcion-edicion" : undefined}
                  style={{ width: "100%", padding: "0.6rem" }}
                />
                {erroresEdicion.descripcion && (
                  <p id="error-descripcion-edicion" role="alert" style={fieldErrorStyle}>
                    {erroresEdicion.descripcion}
                  </p>
                )}
              </div>
              <h3>Ponderaciones de las opciones</h3>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ padding: "0.65rem", border: "1px solid #1D4ED8", background: "#1D4ED8", color: "#FFFFFF", textAlign: "left" }}>
                      Descripción de la opción
                    </th>
                    <th scope="col" style={{ padding: "0.65rem", border: "1px solid #1D4ED8", background: "#1D4ED8", color: "#FFFFFF", textAlign: "left" }}>
                      Ponderación
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {respuestaSeleccionadaEdicion?.opciones.map((opcion) => {
                    const errorPonderacion = erroresEdicion[`ponderacion-${opcion.fila}`];
                    return (
                      <tr key={opcion.fila}>
                        <td style={{ padding: "0.65rem", border: "1px solid #A8B39F" }}>
                          {opcion.descripcion}
                        </td>
                        <td style={{ padding: "0.65rem", border: "1px solid #A8B39F" }}>
                          <input
                            id={`ponderacion-edicion-${opcion.fila}`}
                            type="number"
                            min="0"
                            step="1"
                            aria-label={`Ponderación para ${opcion.descripcion}`}
                            value={formularioEdicion.ponderaciones[opcion.fila] ?? ""}
                            onChange={(event) => {
                              setFormularioEdicion((actual) => ({
                                ...actual,
                                ponderaciones: {
                                  ...actual.ponderaciones,
                                  [opcion.fila]: event.target.value,
                                },
                              }));
                              setErroresEdicion((actuales) => ({
                                ...actuales,
                                [`ponderacion-${opcion.fila}`]: "",
                                ponderaciones: "",
                              }));
                              setErrorSolicitudEdicion("");
                            }}
                            required
                            aria-invalid={Boolean(errorPonderacion || erroresEdicion.ponderaciones)}
                            aria-describedby={
                              errorPonderacion
                                ? `error-ponderacion-edicion-${opcion.fila}`
                                : erroresEdicion.ponderaciones
                                  ? "error-ponderaciones-edicion"
                                  : undefined
                            }
                            style={{ boxSizing: "border-box", width: "100%", padding: "0.55rem" }}
                          />
                          {errorPonderacion && (
                            <p
                              id={`error-ponderacion-edicion-${opcion.fila}`}
                              role="alert"
                              style={fieldErrorStyle}
                            >
                              {errorPonderacion}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {erroresEdicion.ponderaciones && (
                <p id="error-ponderaciones-edicion" role="alert" style={fieldErrorStyle}>
                  {erroresEdicion.ponderaciones}
                </p>
              )}
              {errorSolicitudEdicion && (
                <FeedbackMessage variant="error">
                  No se pudieron guardar los cambios: {errorSolicitudEdicion}
                </FeedbackMessage>
              )}
              <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1rem" }}>
                <Boton
                  texto={guardandoEdicion ? "Guardando..." : "Guardar cambios"}
                  type="submit"
                  disabled={guardandoEdicion}
                />
                <Boton
                  texto="Cancelar"
                  type="button"
                  onClick={() => setPreguntaEnEdicion(null)}
                  disabled={guardandoEdicion}
                />
              </div>
            </form>
          </section>
        </div>
      )}
      {preguntaAEliminar && (
        <ConfirmarEliminacion
          tipoEntidad="pregunta"
          nombre={preguntaAEliminar.nombre}
          error={errorBusqueda}
          cargando={cargando}
          onCancelar={() => {
            setPreguntaAEliminar(null);
            setErrorBusqueda("");
          }}
          onConfirmar={() => void handleEliminarPregunta(preguntaAEliminar)}
        />
      )}
    </div>
  );
}