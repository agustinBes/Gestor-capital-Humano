"use client";

import { useEffect, useState, type FormEvent } from "react";
import Boton from "../../componentes/boton";
import ConfirmarEliminacion from "@/componentes/confirmar-eliminacion";
import BotonCancelarOperacion from "@/componentes/boton-cancelar-operacion";
import BarraBusqueda from "@/componentes/barra-busqueda";
import Tabla from "../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import { playAlertSmooth, preloadAlertAudio } from "@/componentes/alerta-auditiva";
import {
  backendRequest,
  DEFAULT_DELETE_CONSULTOR_ID,
  getErrorMessage,
  getBackendSuccessMessage,
  getSearchEmptyResultMessage,
  isPositiveLongIdentifier,
  type OpcionRespuestaDto,
  type OpcionRespuestaDtoCreate,
} from "@/lib/backend-api";

type OpcionFormulario = {
  fila: number;
  orden: string;
  descripcion: string;
};

type FormularioOpcionRespuesta = {
  nombre: string;
  descripcion: string;
  opciones: OpcionFormulario[];
};

const crearOpcionesIniciales = (): OpcionFormulario[] => [
  { fila: 1, orden: "1", descripcion: "" },
  { fila: 2, orden: "2", descripcion: "" },
];

const formularioVacio = (): FormularioOpcionRespuesta => ({
  nombre: "",
  descripcion: "",
  opciones: crearOpcionesIniciales(),
});

const controlStyle = {
  width: "100%",
  padding: "0.6rem",
  border: "1px solid #667260",
  borderRadius: "4px",
};

const fieldErrorStyle = {
  margin: "0.35rem 0 0",
  color: "#B91C1C",
  fontSize: "0.875rem",
  fontWeight: 700,
};

const overlayStyle = {
  position: "fixed" as const,
  inset: 0,
  zIndex: 1000,
  display: "grid",
  placeItems: "center",
  padding: "1rem",
  background: "rgba(0,0,0,0.5)",
};

export default function GestionarOpcionesRespuesta() {
  const [opcionesRespuesta, setOpcionesRespuesta] = useState<OpcionRespuestaDto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroAplicado, setFiltroAplicado] = useState("");
  const [seleccionada, setSeleccionada] = useState<number | null>(null);
  const [opcionAEliminar, setOpcionAEliminar] = useState<OpcionRespuestaDto | null>(null);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [idEdicion, setIdEdicion] = useState<number | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [consultaRealizada, setConsultaRealizada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [mensajeSinResultados, setMensajeSinResultados] = useState("");
  const [erroresFormulario, setErroresFormulario] = useState<Record<string, string>>({});

  useEffect(() => {
    preloadAlertAudio();
  }, []);

  const consultar = async (filtro = "") => {
    setConsultaRealizada(true);
    setCargando(true);
    setError("");
    setMensaje("");
    setMensajeSinResultados("");
    try {
      const path = filtro
        ? `/opciones-de-respuesta/nombre/${encodeURIComponent(filtro)}`
        : "/opciones-de-respuesta/lista";
      const resultado = await backendRequest<OpcionRespuestaDto[]>(path);
      setOpcionesRespuesta(resultado);
      setSeleccionada(null);
    } catch (errorSolicitud: unknown) {
      setOpcionesRespuesta([]);
      setSeleccionada(null);
      const mensajeNoResultados = getSearchEmptyResultMessage(errorSolicitud);
      if (mensajeNoResultados) {
        setMensajeSinResultados(mensajeNoResultados);
      } else {
        setError(getErrorMessage(errorSolicitud));
      }
    } finally {
      setCargando(false);
    }
  };

  const buscar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const filtro = busqueda.trim();
    setFiltroAplicado(filtro);
    try {
      await consultar(filtro);
    } finally {
      setBusqueda("");
    }
  };

  const refrescarConsulta = async () => {
    if (consultaRealizada) {
      await consultar(filtroAplicado);
      return;
    }

    setOpcionesRespuesta([]);
    setSeleccionada(null);
  };

  const abrirAlta = () => {
    setFormulario(formularioVacio());
    setIdEdicion(null);
    setError("");
    setErroresFormulario({});
    setModalAbierto(true);
  };

  const abrirEdicion = () => {
    const opcionRespuesta = opcionesRespuesta.find((item) => item.id === seleccionada);
    if (!opcionRespuesta) return;
    setFormulario({
      nombre: opcionRespuesta.nombre,
      descripcion: opcionRespuesta.descripcion,
      opciones: opcionRespuesta.opciones.map((opcion) => ({
        fila: opcion.fila,
        orden: String(opcion.orden),
        descripcion: opcion.descripcion,
      })),
    });
    setIdEdicion(opcionRespuesta.id);
    setError("");
    setErroresFormulario({});
    setModalAbierto(true);
  };

  const actualizarOpcion = (
    fila: number,
    campo: "orden" | "descripcion",
    valor: string
  ) => {
    setFormulario((actual) => ({
      ...actual,
      opciones: actual.opciones.map((opcion) =>
        opcion.fila === fila ? { ...opcion, [campo]: valor } : opcion
      ),
    }));
    setErroresFormulario((actual) => {
      const siguiente = { ...actual };
      delete siguiente[`${campo}-${fila}`];
      return siguiente;
    });
  };

  const agregarOpcion = () => {
    setErroresFormulario({});
    setFormulario((actual) => {
      const siguiente = actual.opciones.length + 1;
      return {
        ...actual,
        opciones: [
          ...actual.opciones,
          { fila: siguiente, orden: String(siguiente), descripcion: "" },
        ],
      };
    });
  };

  const quitarOpcion = (fila: number) => {
    setErroresFormulario({});
    setFormulario((actual) => ({
      ...actual,
      opciones: actual.opciones
        .filter((opcion) => opcion.fila !== fila)
        .map((opcion, index) =>
          idEdicion === null
            ? { ...opcion, fila: index + 1, orden: String(index + 1) }
            : opcion
        ),
    }));
  };

  const guardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMensaje("");

    const nuevosErrores: Record<string, string> = {};
    if (!formulario.nombre.trim()) {
      nuevosErrores.nombre = "Ingresá el nombre.";
    } else if (formulario.nombre.length > 50) {
      nuevosErrores.nombre = "El nombre no puede superar 50 caracteres.";
    }
    if (!formulario.descripcion.trim()) {
      nuevosErrores.descripcion = "Ingresá la descripción.";
    } else if (formulario.descripcion.length > 300) {
      nuevosErrores.descripcion = "La descripción no puede superar 300 caracteres.";
    }
    if (formulario.opciones.length < 2) {
      nuevosErrores.opciones = "Se requieren al menos dos opciones de respuesta.";
    }

    const descripcionesNormalizadas = formulario.opciones.map((opcion) =>
      opcion.descripcion.trim().toLocaleLowerCase()
    );
    formulario.opciones.forEach((opcion, index) => {
      const descripcion = opcion.descripcion.trim();
      if (!descripcion) {
        nuevosErrores[`descripcion-${opcion.fila}`] = "Ingresá la descripción de la opción.";
      } else if (descripcion.length > 100) {
        nuevosErrores[`descripcion-${opcion.fila}`] = "La descripción no puede superar 100 caracteres.";
      } else if (descripcionesNormalizadas.filter((item) => item === descripcionesNormalizadas[index]).length > 1) {
        nuevosErrores[`descripcion-${opcion.fila}`] = "Las descripciones de las opciones no pueden repetirse.";
      }
    });

    const ordenes = formulario.opciones.map((opcion) => Number(opcion.orden));
    formulario.opciones.forEach((opcion, index) => {
      const orden = ordenes[index];
      if (
        opcion.orden.trim() === "" ||
        !Number.isInteger(orden) ||
        orden < 1 ||
        orden > formulario.opciones.length
      ) {
        nuevosErrores[`orden-${opcion.fila}`] =
          `El orden debe ser un entero entre 1 y ${formulario.opciones.length}.`;
      } else if (ordenes.filter((item) => item === orden).length > 1) {
        nuevosErrores[`orden-${opcion.fila}`] = "El orden no puede repetirse.";
      }
    });

    setErroresFormulario(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      playAlertSmooth();
      return;
    }

    setGuardando(true);
    try {
      const body: OpcionRespuestaDtoCreate = {
        nombre: formulario.nombre.trim(),
        descripcion: formulario.descripcion.trim(),
        opciones: formulario.opciones.map((opcion) => ({
          fila: opcion.fila,
          orden: Number(opcion.orden),
          descripcion: opcion.descripcion.trim(),
        })),
      };
      const path =
        idEdicion === null
          ? "/opciones-de-respuesta/new"
          : `/opciones-de-respuesta/update/${encodeURIComponent(String(idEdicion))}`;
      const resultado = await backendRequest<OpcionRespuestaDto>(path, {
        method: idEdicion === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setModalAbierto(false);
      await refrescarConsulta();
      setMensaje(
        idEdicion === null
          ? `Opciones de respuesta creadas: ${resultado.nombre}.`
          : `Opciones de respuesta actualizadas: ${resultado.nombre}.`
      );
    } catch (errorSolicitud: unknown) {
      setError(getErrorMessage(errorSolicitud));
      playAlertSmooth();
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (opcionRespuesta: OpcionRespuestaDto) => {
    const idConsultorLimpio = DEFAULT_DELETE_CONSULTOR_ID;
    const idOpcionRespuesta = String(opcionRespuesta.id);
    if (
      !isPositiveLongIdentifier(idOpcionRespuesta) ||
      !isPositiveLongIdentifier(idConsultorLimpio)
    ) {
      setError("Los IDs de opción de respuesta y consultor deben ser enteros positivos válidos.");
      return;
    }

    setCargando(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await backendRequest<unknown>(
        `/opciones-de-respuesta/delete/${encodeURIComponent(idOpcionRespuesta)}/responsable/${encodeURIComponent(idConsultorLimpio)}`,
        { method: "DELETE" }
      );
      await refrescarConsulta();
      setMensaje(getBackendSuccessMessage(respuesta));
      setOpcionAEliminar(null);
    } catch (errorSolicitud: unknown) {
      setError(getErrorMessage(errorSolicitud));
    } finally {
      setCargando(false);
    }
  };

  const solicitarEliminacion = () => {
    const opcionRespuesta = opcionesRespuesta.find((item) => item.id === seleccionada);
    if (!opcionRespuesta) return;
    setError("");
    setMensaje("");
    setOpcionAEliminar(opcionRespuesta);
  };

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 1rem" }}>
      <section
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          padding: "1.5rem",
        }}
      >
        <h1 style={{ textAlign: "center", fontSize: "2rem" }}>Gestionar opciones de respuesta</h1>
        <BarraBusqueda onSubmit={buscar} disabled={cargando}>
          <label className="search-toolbar__field" htmlFor="filtro-opciones-respuesta">
            Opciones de respuesta
            <input
              id="filtro-opciones-respuesta"
              className="search-toolbar__input"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar por nombre"
            />
          </label>
        </BarraBusqueda>

        {cargando && <p role="status">Consultando opciones de respuesta...</p>}

        {consultaRealizada && (
          <Tabla
            columnas={["ID", "Nombre", "Descripción", "Cantidad", "Opciones"]}
            datos={opcionesRespuesta.map((item) => [
              item.id,
              item.nombre,
              item.descripcion,
              item.opciones.length,
              item.opciones
                .slice()
                .sort((a, b) => a.orden - b.orden)
                .map((opcion) => `${opcion.orden}. ${opcion.descripcion}`)
                .join(" | "),
            ])}
            onRowClick={(index) => setSeleccionada(opcionesRespuesta[index]?.id ?? null)}
            seleccionados={opcionesRespuesta.flatMap((item, index) =>
              item.id === seleccionada ? [index] : []
            )}
            mensajeVacio={
              !cargando && !error && opcionesRespuesta.length === 0
                ? mensajeSinResultados || "No hay opciones de respuesta para esa búsqueda."
                : undefined
            }
          />
        )}
        {!consultaRealizada && (
          <FeedbackMessage variant="warning">
            Ingresá un nombre y seleccioná Buscar para ver opciones de respuesta.
          </FeedbackMessage>
        )}
        {error && <FeedbackMessage variant="error">{error}</FeedbackMessage>}
        {mensaje && <FeedbackMessage variant="success">{mensaje}</FeedbackMessage>}
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0.75rem", marginTop: "1rem" }}>
          <Boton texto="Nueva opción de respuesta" onClick={abrirAlta} />
          <Boton texto="Modificar" onClick={abrirEdicion} disabled={seleccionada === null || cargando} />
          <Boton texto="Eliminar" onClick={solicitarEliminacion} disabled={seleccionada === null || cargando} />
          <BotonCancelarOperacion />
        </div>
      </section>

      {opcionAEliminar && (
        <ConfirmarEliminacion
          tipoEntidad="la opción de respuesta"
          nombre={opcionAEliminar.nombre}
          error={error}
          cargando={cargando}
          onCancelar={() => {
            setOpcionAEliminar(null);
            setError("");
          }}
          onConfirmar={() => void eliminar(opcionAEliminar)}
        />
      )}

      {modalAbierto && (
        <div role="dialog" aria-modal="true" aria-labelledby="titulo-form-opciones" style={overlayStyle}>
          <section style={{ width: "100%", maxWidth: "760px", maxHeight: "90vh", overflowY: "auto", background: "#F5F5F5", borderRadius: "8px", padding: "1.5rem" }}>
            <h2 id="titulo-form-opciones" style={{ textAlign: "center", fontSize: "1.5rem" }}>
              {idEdicion === null ? "Nueva opción de respuesta" : "Modificar opción de respuesta"}
            </h2>
            <form onSubmit={guardar} noValidate>
              <ul className="form-field-list">
                <li>
                  <label>
                    Nombre
                    <input
                      id="nombre-opcion-respuesta"
                      value={formulario.nombre}
                      onChange={(event) => {
                        setFormulario((actual) => ({ ...actual, nombre: event.target.value }));
                        setErroresFormulario((actual) => ({ ...actual, nombre: "" }));
                      }}
                      maxLength={50}
                      required
                      disabled={idEdicion !== null}
                      aria-invalid={Boolean(erroresFormulario.nombre)}
                      aria-describedby={erroresFormulario.nombre ? "error-nombre-opcion-respuesta" : undefined}
                      style={controlStyle}
                    />
                    {erroresFormulario.nombre && (
                      <p id="error-nombre-opcion-respuesta" role="alert" style={fieldErrorStyle}>
                        {erroresFormulario.nombre}
                      </p>
                    )}
                  </label>
                </li>
                <li>
                  <label>
                    Descripción
                    <textarea
                      id="descripcion-opcion-respuesta"
                      value={formulario.descripcion}
                      onChange={(event) => {
                        setFormulario((actual) => ({ ...actual, descripcion: event.target.value }));
                        setErroresFormulario((actual) => ({ ...actual, descripcion: "" }));
                      }}
                      maxLength={300}
                      required
                      rows={3}
                      aria-invalid={Boolean(erroresFormulario.descripcion)}
                      aria-describedby={erroresFormulario.descripcion ? "error-descripcion-opcion-respuesta" : undefined}
                      style={controlStyle}
                    />
                    {erroresFormulario.descripcion && (
                      <p id="error-descripcion-opcion-respuesta" role="alert" style={fieldErrorStyle}>
                        {erroresFormulario.descripcion}
                      </p>
                    )}
                  </label>
                </li>
              </ul>

              <h3>Opciones</h3>
              {erroresFormulario.opciones && (
                <p role="alert" style={fieldErrorStyle}>{erroresFormulario.opciones}</p>
              )}
              <p>
                El orden debe ser consecutivo desde 1. Al modificar, el backend no permite cambiar
                la cantidad de opciones ni sus números de fila.
              </p>
              <ul className="form-option-list">
                {formulario.opciones.map((opcion) => (
                  <li key={opcion.fila} className="form-option-item">
                    <label>
                      Orden
                      <input
                        id={`orden-opcion-${opcion.fila}`}
                        type="number"
                        value={opcion.orden}
                        min={1}
                        max={32767}
                        step={1}
                        onChange={(event) => actualizarOpcion(opcion.fila, "orden", event.target.value)}
                        required
                        aria-invalid={Boolean(erroresFormulario[`orden-${opcion.fila}`])}
                        aria-describedby={erroresFormulario[`orden-${opcion.fila}`] ? `error-orden-opcion-${opcion.fila}` : undefined}
                        style={controlStyle}
                      />
                      {erroresFormulario[`orden-${opcion.fila}`] && (
                        <p id={`error-orden-opcion-${opcion.fila}`} role="alert" style={fieldErrorStyle}>
                          {erroresFormulario[`orden-${opcion.fila}`]}
                        </p>
                      )}
                    </label>
                    <label>
                      Descripción
                      <textarea
                        id={`descripcion-opcion-${opcion.fila}`}
                        value={opcion.descripcion}
                        onChange={(event) => actualizarOpcion(opcion.fila, "descripcion", event.target.value)}
                        maxLength={100}
                        required
                        rows={1}
                        aria-invalid={Boolean(erroresFormulario[`descripcion-${opcion.fila}`])}
                        aria-describedby={erroresFormulario[`descripcion-${opcion.fila}`] ? `error-descripcion-opcion-${opcion.fila}` : undefined}
                        style={ {...controlStyle,resize:"none"} }
                      />
                      {erroresFormulario[`descripcion-${opcion.fila}`] && (
                        <p id={`error-descripcion-opcion-${opcion.fila}`} role="alert" style={fieldErrorStyle}>
                          {erroresFormulario[`descripcion-${opcion.fila}`]}
                        </p>
                      )}
                    </label>
                   
                    {idEdicion === null && (
                      <button
                        type="button"
                        onClick={() => quitarOpcion(opcion.fila)}
                        disabled={formulario.opciones.length <= 2}
                        style={{
                          padding: "0.5rem",
                          cursor: formulario.opciones.length <= 2 ? "not-allowed" : "pointer",
                        }}
                      >
                        Quitar
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {idEdicion === null && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
                  <button type="button" onClick={agregarOpcion}>Agregar opción</button>
                </div>
              )}
              {error && <FeedbackMessage variant="error">{error}</FeedbackMessage>}
              <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1rem" }}>
                <Boton texto={guardando ? "Guardando..." : "Guardar"} type="submit" disabled={guardando} />
                <Boton texto="Cancelar" type="button" onClick={() => setModalAbierto(false)} disabled={guardando} />
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
