export const AUTHENTICATED_QUESTIONNAIRE_SESSION_KEY =
  "cuestionario-candidato-autenticado";
export const DEFAULT_DELETE_CONSULTOR_ID = "1";

const JAVA_LONG_MAX_VALUE = "9223372036854775807";

export function isPositiveLongIdentifier(value: string): boolean {
  if (!/^\d+$/.test(value)) return false;

  const normalized = value.replace(/^0+/, "") || "0";
  return (
    normalized !== "0" &&
    (normalized.length < JAVA_LONG_MAX_VALUE.length ||
      (normalized.length === JAVA_LONG_MAX_VALUE.length &&
        normalized <= JAVA_LONG_MAX_VALUE))
  );
}

export type CandidatoDto = {
  id: number;
  nombre: string;
  apellido: string;
  fecha: string;
  mail: string;
  tipo: string;
  documento: string;
  nacionalidad: string;
  genero: string;
  escolaridad: string;
};

export type PuestoCompetenciaDto = {
  nombreCompetencia: string;
  idCompetencia: number;
  ponderacion: number;
};

export type PuestoDtoCreate = {
  codigo: string;
  nombre: string;
  descripcion: string;
  empresa: string;
  caracteristicas: Record<number, number>;
};

export type PuestoDto = {
  idPuesto: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  empresa: string;
  caracteristicas: PuestoCompetenciaDto[];
};

export type TipoCompetencia = "TECNICA" | "ACTITUDINAL" | "GENERICA";

export type FactorDtoSinCompetencia = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  orden: number;
};

export type CompetenciaDtoSinFactores = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  tipo: TipoCompetencia;
};

export type CompetenciaDto = CompetenciaDtoSinFactores & {
  factores: FactorDtoSinCompetencia[];
};

export type CompetenciaDtoCreate = {
  codigo: string;
  nombre: string;
  descripcion: string;
  tipo: TipoCompetencia;
};

export type PuestoOrdenMeritoDto = {
  id: number;
  codigo: string;
  nombre: string;
  empresa: string;
  candidatos: number;
  evaluacionesCompletadas: number;
};

export type EvaluacionOrdenMeritoDto = {
  idCuestionario: number;
  idCandidato: number;
  nombreCandidato: string;
  fecha: string;
  estado: string;
};

export type FactorDto = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  orden: number;
  competencia: CompetenciaDtoSinFactores;
};

export type FactorDtoCreate = {
  id_competencia: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  nroOrden: number;
};

export type OpcionDto = {
  fila: number;
  orden: number;
  descripcion: string;
};

export type OpcionRespuestaDto = {
  id: number;
  nombre: string;
  descripcion: string;
  opciones: OpcionDto[];
};

export type OpcionDtoCreate = {
  fila: number;
  orden: number;
  descripcion: string;
};

export type OpcionRespuestaDtoCreate = {
  nombre: string;
  descripcion: string;
  opciones: OpcionDtoCreate[];
};

export type PreguntaDto = {
  id: number;
  nombre: string;
  pregunta: string;
  descripcion: string;
  respuesta: OpcionRespuestaDto;
  factor: FactorDto;
  ponderaciones: {
    idOpcionRespuesta: number;
    opcion: number;
    puntaje: number;
  }[];
};

export type PreguntaDtoCreate = {
  idFactor: number;
  titulo: string;
  pregunta: string;
  descripcion: string;
  id_opcionRespuesta: number;
  ponderaciones: number[];
};

export type ItemPuestoCompetencia = {
  idCompetencia: number;
  ponderacion: number;
};

export type ItemCuestionarioDto = {
  idPregunta: number;
  titulo: string;
  pregunta: string;
  descripcion: string;
  opcionSeleccionada: number | null;
  opciones: OpcionDto[];
};

export type BloqueDto = {
  numero: number;
  completado: boolean;
  items: ItemCuestionarioDto[];
};

export type CuestionarioDto = {
  idCuestionario: number;
  idCandidato: number;
  idPuesto: number;
  bloques: BloqueDto[];
};

export type EvaluadosDto = {
  apellido: string;
  nombre: string;
  "tipoDocumento de Documento": string;
  "Numero de Documento": string;
  "clave de ingreso": string;
};

export class BackendApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly statusText: string
  ) {
    super(message);
    this.name = "BackendApiError";
  }
}

const DEFAULT_BACKEND_ERROR_MESSAGE = "El servidor no pudo completar la solicitud.";
const activeBackendRequests = new Set<AbortController>();

export function cancelPendingBackendRequests(): void {
  activeBackendRequests.forEach((controller) => controller.abort());
}

export function getBackendErrorMessage(detail: string): string {
  if (!detail.trim()) return DEFAULT_BACKEND_ERROR_MESSAGE;

  try {
    const body: unknown = JSON.parse(detail);
    if (typeof body === "object" && body !== null) {
      const errorBody = body as Record<string, unknown>;
      const backendMessage = [
        errorBody.mensaje,
        errorBody.message,
        errorBody.detail,
      ].find(
        (candidate): candidate is string =>
          typeof candidate === "string" && Boolean(candidate.trim())
      );
      return backendMessage?.trim() ?? DEFAULT_BACKEND_ERROR_MESSAGE;
    }

    if (typeof body === "string" && body.trim()) return body.trim();
  } catch {
    return detail.trim();
  }

  return detail.trim();
}

export function getBackendSuccessMessage(response: unknown): string {
  if (typeof response === "string" && response.trim()) return response.trim();

  if (typeof response === "object" && response !== null) {
    const body = response as Record<string, unknown>;
    const message = [body.message, body.mensaje].find(
      (candidate): candidate is string =>
        typeof candidate === "string" && Boolean(candidate.trim())
    );
    if (message) return message.trim();
  }

  throw new Error("El servidor completó la operación sin devolver un mensaje.");
}

export async function backendRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const abortFromExternalSignal = () => controller.abort(externalSignal?.reason);
  if (externalSignal?.aborted) {
    abortFromExternalSignal();
  } else {
    externalSignal?.addEventListener("abort", abortFromExternalSignal, { once: true });
  }
  activeBackendRequests.add(controller);

  try {
    const response = await fetch(`/api/backend${path}`, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      const message = getBackendErrorMessage(await response.text());
      throw new BackendApiError(
        message,
        response.status,
        response.statusText
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      return (await response.json()) as T;
    }
    return (await response.text()) as T;
  } finally {
    activeBackendRequests.delete(controller);
    externalSignal?.removeEventListener("abort", abortFromExternalSignal);
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof BackendApiError) {
    return error.message || DEFAULT_BACKEND_ERROR_MESSAGE;
  }
  return error instanceof Error ? error.message : "No se pudo completar la solicitud.";
}

export function getSearchEmptyResultMessage(error: unknown): string | null {
  if (!(error instanceof BackendApiError) || error.status !== 404) return null;

  const message = error.message
    .replace(/^\s*\(?404(?:\s+Not Found)?\)?\s*:?\s*/i, "")
    .trim();
  if (!message || message === DEFAULT_BACKEND_ERROR_MESSAGE) {
    return "No se encontraron resultados para los filtros seleccionados.";
  }
  return message;
}
