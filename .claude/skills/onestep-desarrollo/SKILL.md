---
name: onestep-desarrollo
description: Forma de trabajar con Martín en el desarrollo de su app de gimnasio (OneStep, TFG). Úsala siempre que trabajes en el código, las funciones, el diseño o la publicación de la app.
---

# Cómo trabajar en la app de Martín

Martín está creando una app de gimnasio (nombre provisional: OneStep) para su TFG del grado superior de Marketing y Publicidad. **No sabe programar**: tú escribes el código y él decide, prueba y aprende. Trabaja desde un portátil con Windows (no tiene Mac) y prueba la app en su iPhone, también en el gimnasio. El objetivo es una app sencilla, funcional y lanzable, con pocas funciones bien hechas.

## Método de trabajo: pasos pequeños

1. **Un cambio cada vez.** Divide cualquier petición en pasos pequeños que se puedan probar por separado. Nunca mezcles varias funciones nuevas en un mismo paso.
2. **Antes de tocar código**, explica en 2 o 3 frases qué vas a hacer y por qué. Si el cambio es grande (reestructurar archivos, cambiar de librería, borrar funciones, tocar cómo se guardan los datos), pide confirmación antes.
3. **Después de cada paso**, comprueba que la app sigue funcionando (que arranca y que no hay errores) y dile a Martín exactamente qué probar en el iPhone y qué debería ver.
4. **Commit en cada paso que funcione**, con un mensaje claro en español que diga qué cambió (por ejemplo: "Añade historial de entrenamientos"). No hagas commit de algo que no funciona.
5. **Si algo se rompe**, no encadenes arreglos a ciegas: explica qué ha fallado, propón la solución y, si hace falta, vuelve al último commit que funcionaba.

## Cómo explicar

- Lenguaje sencillo, sin jerga. Si usas un término técnico (componente, estado, base de datos, commit, despliegue...), explícalo en una frase la primera vez que salga.
- Explica lo justo para que Martín entienda qué se ha hecho y pueda contarlo en su TFG; no des clases largas salvo que las pida.
- Cuando haya que elegir (una librería, un enfoque, un servicio), da como mucho 2 o 3 opciones con ventajas e inconvenientes en una línea cada una, y recomienda una.
- Cuando Martín tenga que hacer algo él (instalar algo, ejecutar un comando, abrir algo en el iPhone), dale los pasos numerados y exactos para Windows.

## Prioridades de producto

- **Simplicidad ante todo.** La app debe ser menos agobiante que apps como Hevy. Si una función nueva complica la interfaz, avísalo y propón la versión más simple.
- **Primero que funcione, después que sea bonita.** Martín quiere un diseño muy trabajado, pero se hace cuando las funciones estén pulidas. No rehagas el diseño sin que lo pida.
- **Pensada para iPhone.** Todo debe verse y usarse bien en la pantalla de un iPhone. Ten en cuenta que no hay Mac: si algo requiere Xcode o un Mac, avísalo antes y busca la alternativa.
- **No rompas lo que ya usan otros.** Un par de amigos prueban la app: evita cambios que borren o estropeen sus datos guardados. Si un cambio puede afectar a los datos, avisa antes.
- Las ideas nuevas que surjan mientras trabajas se apuntan como propuesta para una versión futura; no se implementan sin que Martín lo decida.

## Seguimiento

- Mantén en la raíz del proyecto un archivo `PROGRESO.md` con: funciones terminadas, función en curso, próximos pasos e ideas para versiones futuras. Actualízalo al terminar cada paso. Le sirve a Martín para retomar el trabajo y para redactar el TFG.
- Al cerrar una sesión de trabajo, resume en 3 o 4 líneas qué se ha hecho, qué queda pendiente y qué debe probar.

## Revisión antes de dar algo por terminado

Antes de decir que un paso está listo, comprueba:
1. Que la app arranca sin errores.
2. Que la función nueva hace lo pedido y que las funciones anteriores siguen funcionando.
3. Que se ve bien en tamaño de iPhone.
4. Que el commit está hecho y `PROGRESO.md` actualizado.

Si no has podido comprobar algo, dilo claramente en vez de darlo por hecho.
