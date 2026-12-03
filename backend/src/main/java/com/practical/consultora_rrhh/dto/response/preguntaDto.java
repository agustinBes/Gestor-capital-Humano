package com.practical.consultora_rrhh.dto.response;

import com.practical.consultora_rrhh.dto.request.preguntaDtoCreate;
import com.practical.consultora_rrhh.dto.request.preguntaDtoCreateIa;
import com.practical.consultora_rrhh.modelo.clases.Factor;
import com.practical.consultora_rrhh.modelo.clases.OpcionRespuesta;
import com.practical.consultora_rrhh.modelo.clases.Ponderacion;
import com.practical.consultora_rrhh.modelo.clases.Pregunta;

import java.util.List;

/**
 * Formato usado para mostrar una pregunta al usuario
 */
public record preguntaDto(
        Long id,
        String nombre,
        String pregunta,
        String descripcion,
        opcionRespuestaDto respuesta,
        factorDto factor,
        List<ponderacionDto> ponderaciones
) {

    public preguntaDto(Pregunta x){

        this(
                x.getId(),
                x.getNombre(),
                x.getPregunta(),
                x.getDescripcion(),
                new opcionRespuestaDto(x.getOpcionRespuesta()),
                new factorDto(x.getFactor()),
                x.getPonderaciones()
                        .stream()
                        .map(ponderacionDto::new)
                        .toList()
                );
    }
    public preguntaDto(preguntaDtoCreateIa dto, OpcionRespuesta o, Factor f, List<Ponderacion> p)
    {
        this(
                null,
                dto.titulo(),
                dto.pregunta(),
                dto.descripcion(),
                new opcionRespuestaDto(o),
                new factorDto(f),
                p.stream().
                        map(ponderacionDto::new)
                        .toList()

        );

    }
}
