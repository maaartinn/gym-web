// ============================================================
// LÓGICA DE LA APP
// Los datos fijos están en ejercicios.js y rutinas-predeterminadas.js.
// El aspecto (colores, tamaños) está en estilos.css.
// ============================================================


// ============================================================
// GUARDAR Y LEER DATOS EN EL NAVEGADOR
// Lo que crea cada persona se guarda en el navegador (localStorage),
// separado de los datos fijos del código.
//
// Cada dato se guarda junto con el número de versión de su formato:
//   { version: 1, datos: [...] }
// Si algún día cambia la forma de los datos, se sube VERSION_DATOS y se
// añade en actualizarFormato() el paso que convierte lo antiguo en lo
// nuevo. Así no se pierde nada de lo que ya tenga guardado cada persona.
// ============================================================
const VERSION_DATOS = 4;

const CLAVE_MIS_RUTINAS = "misRutinas";
const CLAVE_MIS_EJERCICIOS = "misEjercicios";
const CLAVE_ENTRENAMIENTOS = "entrenamientos";
const CLAVE_ENTRENAMIENTO_EN_CURSO = "entrenamientoEnCurso";
const CLAVE_PESOS = "pesos";
const CLAVE_SUPLEMENTOS = "suplementos";
const CLAVE_MARCAS_SUPLEMENTOS = "marcasSuplementos";
const CLAVE_AJUSTES = "ajustes";

// Convierte unos datos guardados con un formato antiguo al formato actual,
// paso a paso: de la versión 0 a la 1, de la 1 a la 2...
// "clave" dice qué dato es, por si un cambio solo afecta a uno.
function actualizarFormato(clave, version, datos) {
  // Versión 0: antes de que hubiera número de versión, las listas se
  // guardaban tal cual. Su contenido es igual que en la versión 1.
  if (version === 0) {
    version = 1;
  }

  // De la versión 1 a la 2: cada ejercicio de un entrenamiento (guardado
  // o en curso) tiene una nota. Los antiguos no tenían: se les pone una
  // nota vacía. Si ya tienen una (por ejemplo, guardada por una versión
  // vieja de la app abierta en otro momento), se respeta.
  if (version === 1) {
    if (clave === CLAVE_ENTRENAMIENTOS && Array.isArray(datos)) {
      datos.forEach(anadirNotasVacias);
    }
    if (clave === CLAVE_ENTRENAMIENTO_EN_CURSO && datos) {
      anadirNotasVacias(datos);
    }
    version = 2;
  }

  // De la versión 2 a la 3: cada entrenamiento guardado tiene su duración
  // en segundos (duracion). Los antiguos no la tenían, pero sí la hora de
  // inicio y la de fin (fecha), así que se calcula con ellas. Si no se
  // puede calcular, se queda en null (y no se muestra). Si ya tienen una,
  // se respeta.
  if (version === 2) {
    if (clave === CLAVE_ENTRENAMIENTOS && Array.isArray(datos)) {
      datos.forEach(anadirDuracion);
    }
    version = 3;
  }

  // De la versión 3 a la 4: cada serie de un entrenamiento guardado
  // tiene su número de serie original (numero: 1, 2, 3...), para
  // compararla con la serie del mismo número otro día. Las antiguas no lo
  // tenían: se les pone según el orden en que están guardadas. Si ya
  // tienen uno, se respeta.
  if (version === 3) {
    if (clave === CLAVE_ENTRENAMIENTOS && Array.isArray(datos)) {
      datos.forEach(anadirNumerosDeSerie);
    }
    version = 4;
  }

  // Cuando exista la versión 5, aquí irá algo así:
  // if (version === 4) {
  //   datos = ...convertir los datos...;
  //   version = 5;
  // }

  return datos;
}

// Pone nota: "" a los ejercicios de un entrenamiento que no tengan nota
function anadirNotasVacias(entrenamiento) {
  if (!entrenamiento || !Array.isArray(entrenamiento.ejercicios)) {
    return;
  }
  entrenamiento.ejercicios.forEach(function (ejercicio) {
    if (ejercicio && typeof ejercicio.nota !== "string") {
      ejercicio.nota = "";
    }
  });
}

// Pone a un entrenamiento guardado antiguo su duración, calculada con la
// hora de inicio y la de fin. null si falta alguna o no tiene sentido.
function anadirDuracion(entrenamiento) {
  if (!entrenamiento || typeof entrenamiento.duracion === "number") {
    return;
  }
  const milisegundos = Date.parse(entrenamiento.fecha) - Date.parse(entrenamiento.inicio);
  entrenamiento.duracion = milisegundos >= 0 ? Math.round(milisegundos / 1000) : null; // NaN >= 0 es false
}

// Pone a las series de un entrenamiento guardado antiguo su número
// (1, 2, 3...), según el orden en que están guardadas
function anadirNumerosDeSerie(entrenamiento) {
  if (!entrenamiento || !Array.isArray(entrenamiento.ejercicios)) {
    return;
  }
  entrenamiento.ejercicios.forEach(function (ejercicio) {
    if (!ejercicio || !Array.isArray(ejercicio.series)) {
      return;
    }
    ejercicio.series.forEach(function (serie, posicion) {
      if (serie && typeof serie.numero !== "number") {
        serie.numero = posicion + 1;
      }
    });
  });
}

// Lee un dato guardado en el navegador, ya en el formato actual.
// Devuelve null si no hay nada o no se puede leer.
function leerDatos(clave) {
  try {
    const texto = localStorage.getItem(clave);
    if (!texto) {
      return null;
    }
    const guardado = JSON.parse(texto);
    if (Array.isArray(guardado)) {
      return actualizarFormato(clave, 0, guardado); // Formato antiguo, sin versión
    }
    if (guardado && typeof guardado.version === "number") {
      return actualizarFormato(clave, guardado.version, guardado.datos);
    }
    return null;
  } catch (error) {
    return null;
  }
}

// Guarda un dato en el navegador, con el número de versión actual.
// Devuelve false si el navegador no deja guardar.
function guardarDatos(clave, datos) {
  try {
    localStorage.setItem(clave, JSON.stringify({ version: VERSION_DATOS, datos: datos }));
    return true;
  } catch (error) {
    return false;
  }
}

function borrarDatos(clave) {
  try {
    localStorage.removeItem(clave);
  } catch (error) {
    // Si no se puede borrar, no pasa nada grave: se ignora
  }
}

// Lee una lista guardada en el navegador (o una lista vacía si no hay)
function leerLista(clave) {
  const lista = leerDatos(clave);
  return Array.isArray(lista) ? lista : [];
}


// ============================================================
// EJERCICIOS
// ============================================================
const NOMBRES_MEDICION = {
  "peso": "Peso",
  "peso-corporal": "Peso corporal",
  "tiempo": "Tiempo"
};

// Todos los ejercicios: los de la lista inicial y los creados por la persona
function todosLosEjercicios() {
  return EJERCICIOS_BASE.concat(leerLista(CLAVE_MIS_EJERCICIOS));
}

// Los ejercicios que salen en el buscador. Si la persona creó un ejercicio
// propio con el mismo nombre que uno de la lista inicial (por ejemplo,
// porque se añadió a la lista después), solo sale el suyo: así no aparece
// repetido y sigue usando el mismo de siempre, con su historial.
function ejerciciosDelBuscador() {
  const misEjercicios = leerLista(CLAVE_MIS_EJERCICIOS);
  const nombresPropios = misEjercicios.map(function (ejercicio) {
    return normalizar(ejercicio.nombre);
  });
  return EJERCICIOS_BASE
    .filter(function (ejercicio) {
      return !nombresPropios.includes(normalizar(ejercicio.nombre));
    })
    .concat(misEjercicios);
}

function buscarEjercicio(id) {
  return todosLosEjercicios().find(function (ejercicio) {
    return ejercicio.id === id;
  });
}

function nombreDeEjercicio(id) {
  const ejercicio = buscarEjercicio(id);
  return ejercicio ? ejercicio.nombre : "Ejercicio no encontrado";
}

// Pasa un texto a minúsculas y sin tildes, para comparar sin fallos.
// Así "jalon" encuentra "Jalón".
function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}


// ============================================================
// RUTINAS
// ============================================================

// Busca una rutina por su tipo ("predeterminada" o "mia") y su id
function buscarRutina(tipo, id) {
  const lista = tipo === "predeterminada" ? RUTINAS_PREDETERMINADAS : leerLista(CLAVE_MIS_RUTINAS);
  return lista.find(function (rutina) {
    return rutina.id === id;
  });
}

// Guarda una rutina propia en el navegador. Es el único sitio que lo hace.
// Si ya existe una con el mismo id, la reemplaza; si no, la añade al final.
// Devuelve false si el navegador no deja guardar.
function guardarEnMisRutinas(rutina) {
  const misRutinas = leerLista(CLAVE_MIS_RUTINAS);
  const posicion = misRutinas.findIndex(function (guardada) {
    return guardada.id === rutina.id;
  });

  if (posicion >= 0) {
    misRutinas[posicion] = rutina; // Ya existía: se reemplaza
  } else {
    misRutinas.push(rutina);       // Es nueva: se añade al final
  }

  return guardarDatos(CLAVE_MIS_RUTINAS, misRutinas);
}

// Un id nuevo para una rutina propia
function nuevoIdRutina() {
  return "r" + Date.now();
}

// Nombre para la copia de una rutina, sin repetir uno que ya exista en "Mis rutinas":
// "Tren superior (copia)", "Tren superior (copia 2)", "Tren superior (copia 3)"...
function nombreParaCopia(nombreOriginal) {
  const nombresUsados = leerLista(CLAVE_MIS_RUTINAS).map(function (rutina) {
    return normalizar(rutina.nombre);
  });

  let nombre = nombreOriginal + " (copia)";
  let numero = 2;
  while (nombresUsados.includes(normalizar(nombre))) {
    nombre = nombreOriginal + " (copia " + numero + ")";
    numero++;
  }
  return nombre;
}

// Texto con el número de ejercicios: "1 ejercicio", "5 ejercicios"...
function textoCantidad(rutina) {
  const cantidad = rutina.ejercicios.length;
  return cantidad === 1 ? "1 ejercicio" : cantidad + " ejercicios";
}

// Crea una tarjeta con un título, un texto debajo y algo a la derecha
function crearTarjeta(titulo, subtitulo, derecha) {
  const tarjeta = document.createElement("button");
  tarjeta.className = "tarjeta";

  const textos = document.createElement("span");
  const nombre = document.createElement("span");
  nombre.className = "tarjeta-nombre";
  nombre.textContent = titulo;
  const debajo = document.createElement("span");
  debajo.className = "tarjeta-cantidad";
  debajo.textContent = subtitulo;
  textos.appendChild(nombre);
  textos.appendChild(debajo);

  tarjeta.appendChild(textos);
  tarjeta.appendChild(derecha);
  return tarjeta;
}

function crearFlecha() {
  const flecha = document.createElement("span");
  flecha.className = "tarjeta-flecha";
  flecha.textContent = "›";
  return flecha;
}

// Rellena una lista con una tarjeta por rutina.
// Al pulsar una tarjeta, se llama a alElegir con esa rutina.
function pintarListaRutinas(idLista, rutinas, alElegir) {
  const lista = document.getElementById(idLista);
  lista.innerHTML = "";
  rutinas.forEach(function (rutina) {
    const tarjeta = crearTarjeta(rutina.nombre, textoCantidad(rutina), crearFlecha());
    tarjeta.addEventListener("click", function () {
      alElegir(rutina);
    });
    lista.appendChild(tarjeta);
  });
}

// Rellena la pantalla de rutinas con las tarjetas. Al pulsar una, se abre su detalle.
function pintarRutinas() {
  pintarListaRutinas("lista-predeterminadas", RUTINAS_PREDETERMINADAS, function (rutina) {
    irA("predeterminada-" + rutina.id);
  });

  const misRutinas = leerLista(CLAVE_MIS_RUTINAS);
  pintarListaRutinas("lista-mis-rutinas", misRutinas, function (rutina) {
    irA("mia-" + rutina.id);
  });
  document.getElementById("mis-rutinas-vacio").hidden = misRutinas.length > 0;
}

// La rutina que se está viendo en la pantalla de detalle
let rutinaEnDetalle = null;

// Rellena la pantalla de detalle con el nombre y los ejercicios de una rutina.
// "Editar" y "Borrar" solo aparecen en las rutinas propias.
function pintarDetalle(rutina, tipo) {
  rutinaEnDetalle = rutina;

  document.getElementById("detalle-nombre").textContent = rutina.nombre;
  const lista = document.getElementById("detalle-ejercicios");
  lista.innerHTML = "";
  rutina.ejercicios.forEach(function (id) {
    const elemento = document.createElement("li");
    if (buscarEjercicio(id)) {
      elemento.appendChild(crearEnlaceEjercicio(id, nombreDeEjercicio(id)));
    } else {
      elemento.textContent = nombreDeEjercicio(id); // "Ejercicio no encontrado": no hay nada que abrir
    }
    lista.appendChild(elemento);
  });

  document.getElementById("boton-copiar-rutina").hidden = tipo !== "predeterminada";
  document.getElementById("acciones-rutina").hidden = tipo !== "mia";
  document.getElementById("error-detalle").hidden = true;
}

// "Copiar a mis rutinas": crea una rutina propia nueva con los mismos ejercicios.
// La copia es independiente: tiene su propio id y su propia lista de ejercicios,
// así que editarla o borrarla no toca la original (que vive en el código).
document.getElementById("boton-copiar-rutina").addEventListener("click", function () {
  const copia = {
    id: nuevoIdRutina(),
    nombre: nombreParaCopia(rutinaEnDetalle.nombre),
    ejercicios: rutinaEnDetalle.ejercicios.slice()
  };

  if (!guardarEnMisRutinas(copia)) {
    mostrarError(document.getElementById("error-detalle"), "No se ha podido copiar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  mostrarAvisoBreve("Copiada a «Mis rutinas»");

  // Se sustituye esta pantalla por el detalle de la copia, en vez de añadir
  // una más: así "Volver" lleva a "Rutinas", donde ya aparece la copia.
  history.replaceState(history.state, "", "#mia-" + copia.id);
  mostrarPantallaActual();
});

document.getElementById("boton-editar-rutina").addEventListener("click", function () {
  empezarEdicion(rutinaEnDetalle);
  irA("editar-mia-" + rutinaEnDetalle.id);
});

// "Borrar" pregunta antes de eliminar la rutina
document.getElementById("boton-borrar-rutina").addEventListener("click", function () {
  const seguro = confirm("¿Seguro que quieres borrar la rutina «" + rutinaEnDetalle.nombre + "»? No se puede deshacer.");
  if (!seguro) {
    return;
  }

  const misRutinas = leerLista(CLAVE_MIS_RUTINAS).filter(function (rutina) {
    return rutina.id !== rutinaEnDetalle.id;
  });

  if (!guardarDatos(CLAVE_MIS_RUTINAS, misRutinas)) {
    mostrarError(document.getElementById("error-detalle"), "No se ha podido borrar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  volver(); // De vuelta a "Rutinas", donde ya no aparece
});


// ============================================================
// CREAR Y EDITAR RUTINA
// Las dos cosas usan la misma pantalla y el mismo código.
// Mientras se prepara, la rutina vive solo aquí (en memoria).
// Se guarda en el navegador al pulsar "Guardar".
// ============================================================
let ejerciciosNuevaRutina = []; // ids de los ejercicios añadidos, en orden
let idRutinaEnEdicion = null;   // null = rutina nueva; si no, el id de la rutina que se edita

const campoNombreRutina = document.getElementById("nombre-rutina");
const errorRutina = document.getElementById("error-rutina");

function mostrarError(elemento, mensaje) {
  elemento.textContent = mensaje;
  elemento.hidden = false;
}

// Muestra un aviso abajo durante unos segundos.
// Si se le pasa "alDeshacer", el aviso lleva el botón "Deshacer" y dura
// más (5 segundos); al pulsarlo se llama a alDeshacer. Solo se puede
// deshacer lo último: un aviso nuevo sustituye al anterior.
const SEGUNDOS_AVISO = 2.5;
const SEGUNDOS_AVISO_DESHACER = 5;
const avisoFlotante = document.getElementById("aviso-flotante");
const botonDeshacer = document.getElementById("aviso-deshacer");
let temporizadorAviso = null;
let deshacerPendiente = null;

function mostrarAvisoBreve(mensaje, alDeshacer) {
  document.getElementById("aviso-texto").textContent = mensaje;
  deshacerPendiente = alDeshacer || null;
  botonDeshacer.hidden = !deshacerPendiente;
  avisoFlotante.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(olvidarDeshacer, (deshacerPendiente ? SEGUNDOS_AVISO_DESHACER : SEGUNDOS_AVISO) * 1000);
}

// Esconde el aviso y ya no se puede deshacer lo último
function olvidarDeshacer() {
  clearTimeout(temporizadorAviso);
  avisoFlotante.hidden = true;
  deshacerPendiente = null;
}

botonDeshacer.addEventListener("click", function () {
  const alDeshacer = deshacerPendiente;
  olvidarDeshacer(); // Antes de deshacer: así un doble toque no deshace dos veces
  if (alDeshacer) {
    alDeshacer();
    repintarTrasDeshacer();
  }
});

// Después de deshacer, se vuelve a dibujar la pantalla en la que se está
// (se puede deshacer desde otra pantalla, por ejemplo al pulsar "Listo")
function repintarTrasDeshacer() {
  const id = pantallaActual().id;
  if (id === "pantalla-anadir-ejercicio") {
    pintarResultados();
  } else if (id === "pantalla-crear-rutina") {
    pintarCrearRutina();
  } else if (id === "pantalla-entrenamiento") {
    pintarEntrenamiento();
  }
}

// Añadir y quitar ejercicios de la rutina que se prepara. Son las únicas
// funciones que lo hacen: las usan "Crear rutina" y "Añadir ejercicio".
// Cada una deja un aviso con "Deshacer". El deshacer solo actúa si se
// sigue preparando la misma rutina (la lista no se ha cambiado por otra).
function anadirARutina(ejercicio) {
  const lista = ejerciciosNuevaRutina;
  lista.push(ejercicio.id);
  mostrarAvisoBreve("Añadido: " + ejercicio.nombre, function () {
    const posicion = lista.lastIndexOf(ejercicio.id);
    if (lista === ejerciciosNuevaRutina && posicion >= 0) {
      lista.splice(posicion, 1);
    }
  });
}

function quitarDeRutina(posicion) {
  const lista = ejerciciosNuevaRutina;
  const id = lista[posicion];
  lista.splice(posicion, 1);
  // La rutina no se guarda hasta pulsar "Guardar", y "Guardar" no deja
  // guardarla sin ejercicios; aquí solo se avisa
  const aviso = "Quitado: " + nombreDeEjercicio(id) + (lista.length === 0 ? ". La rutina se ha quedado sin ejercicios" : "");
  mostrarAvisoBreve(aviso, function () {
    if (lista === ejerciciosNuevaRutina) {
      lista.splice(Math.min(posicion, lista.length), 0, id); // De vuelta a su sitio
    }
  });
}

// Deja la pantalla en blanco, para crear una rutina nueva
function empezarRutinaNueva() {
  olvidarDeshacer();
  idRutinaEnEdicion = null;
  ejerciciosNuevaRutina = [];
  campoNombreRutina.value = "";
  errorRutina.hidden = true;
}

// Carga en la pantalla los datos de una rutina que ya existe, para editarla
function empezarEdicion(rutina) {
  olvidarDeshacer();
  idRutinaEnEdicion = rutina.id;
  ejerciciosNuevaRutina = rutina.ejercicios.slice(); // una copia: no se toca la original hasta guardar
  campoNombreRutina.value = rutina.nombre;
  errorRutina.hidden = true;
}

// Cambia de sitio dos ejercicios de la lista
function intercambiar(posicionA, posicionB) {
  const guardado = ejerciciosNuevaRutina[posicionA];
  ejerciciosNuevaRutina[posicionA] = ejerciciosNuevaRutina[posicionB];
  ejerciciosNuevaRutina[posicionB] = guardado;
  pintarCrearRutina();
}

function crearBotonPequeno(clase, texto, descripcion, alPulsar) {
  const boton = document.createElement("button");
  boton.className = clase;
  boton.textContent = texto;
  boton.setAttribute("aria-label", descripcion);
  boton.addEventListener("click", alPulsar);
  return boton;
}

// Muestra los ejercicios añadidos, cada uno con sus botones subir, bajar y quitar
function pintarCrearRutina() {
  document.getElementById("titulo-crear-rutina").textContent =
    idRutinaEnEdicion ? "Editar rutina" : "Crear rutina";

  const lista = document.getElementById("ejercicios-nueva-rutina");
  lista.innerHTML = "";
  const ultima = ejerciciosNuevaRutina.length - 1;

  ejerciciosNuevaRutina.forEach(function (id, posicion) {
    const elemento = document.createElement("li");

    const nombre = document.createElement("span");
    nombre.className = "ejercicio-nombre";
    nombre.textContent = nombreDeEjercicio(id);

    const controles = document.createElement("span");
    controles.className = "controles-ejercicio";

    const subir = crearBotonPequeno("boton-mover", "↑", "Subir", function () {
      intercambiar(posicion, posicion - 1);
    });
    subir.disabled = posicion === 0;

    const bajar = crearBotonPequeno("boton-mover", "↓", "Bajar", function () {
      intercambiar(posicion, posicion + 1);
    });
    bajar.disabled = posicion === ultima;

    const quitar = crearBotonPequeno("boton-quitar", "Quitar", "Quitar", function () {
      quitarDeRutina(posicion);
      pintarCrearRutina();
    });

    controles.appendChild(subir);
    controles.appendChild(bajar);
    controles.appendChild(quitar);
    elemento.appendChild(nombre);
    elemento.appendChild(controles);
    lista.appendChild(elemento);
  });

  document.getElementById("nueva-rutina-vacio").hidden = ejerciciosNuevaRutina.length > 0;
}

// Al entrar en "Crear rutina": si quedaba a medias una edición, se descarta
function abrirCrearRutina() {
  if (idRutinaEnEdicion !== null) {
    empezarRutinaNueva();
  }
  pintarCrearRutina();
}

// Guarda la rutina, tanto si es nueva como si se está editando
function guardarRutina() {
  const nombre = campoNombreRutina.value.trim();

  if (nombre === "") {
    mostrarError(errorRutina, "Escribe un nombre para la rutina.");
    return;
  }
  if (ejerciciosNuevaRutina.length === 0) {
    mostrarError(errorRutina, "Añade al menos un ejercicio.");
    return;
  }

  const rutina = {
    id: idRutinaEnEdicion || nuevoIdRutina(),
    nombre: nombre,
    ejercicios: ejerciciosNuevaRutina.slice()
  };

  if (!guardarEnMisRutinas(rutina)) {
    mostrarError(errorRutina, "No se ha podido guardar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  empezarRutinaNueva();
  volver(); // De vuelta a la pantalla anterior ("Rutinas" o el detalle), ya actualizada
}

document.getElementById("boton-crear-rutina").addEventListener("click", function () {
  empezarRutinaNueva();
  irA("crear-rutina");
});

campoNombreRutina.addEventListener("input", function () {
  errorRutina.hidden = true;
});

document.getElementById("boton-guardar-rutina").addEventListener("click", guardarRutina);


// ============================================================
// ¿PARA QUÉ SE ELIGE UN EJERCICIO?
// "Añadir ejercicio" y "Crear ejercicio" sirven para tres cosas:
//   { modo: "rutina" }                 → añadirlo a la rutina que se prepara
//   { modo: "anadir" }                 → añadirlo al final del entrenamiento en curso
//   { modo: "reemplazar", numero: 2 }  → ponerlo en lugar del 2.º ejercicio del entrenamiento
// Los dos últimos van en la dirección (por ejemplo,
// #entrenamiento-reemplazar-buscar-2), así que no se pierden al recargar.
// ============================================================
let destinoEjercicio = { modo: "rutina" };

// El ejercicio del entrenamiento que se va a reemplazar (o undefined si no hay)
function ejercicioAReemplazar() {
  return entrenamientoEnCurso ? entrenamientoEnCurso.ejercicios[destinoEjercicio.numero - 1] : undefined;
}

// Si un ejercicio ya está en la rutina o en el entrenamiento, según el destino
function yaElegido(idEjercicio) {
  if (destinoEjercicio.modo === "rutina") {
    return ejerciciosNuevaRutina.includes(idEjercicio);
  }
  return Boolean(entrenamientoEnCurso) && entrenamientoEnCurso.ejercicios.some(function (ejercicio) {
    return ejercicio.id === idEjercicio;
  });
}

// Usa el ejercicio elegido (o recién creado) según el destino, con un aviso
// breve con "Deshacer"
function usarEjercicio(ejercicio) {
  if (destinoEjercicio.modo === "rutina") {
    anadirARutina(ejercicio);
  } else if (entrenamientoEnCurso) {
    ponerEnEntrenamiento(ejercicio);
  }
}

// Lo contrario: quita de la rutina o del entrenamiento un ejercicio que ya
// estaba (al desmarcarlo en "Añadir ejercicio")
function dejarDeUsarEjercicio(ejercicio) {
  if (destinoEjercicio.modo === "rutina") {
    quitarDeRutina(ejerciciosNuevaRutina.indexOf(ejercicio.id));
    return;
  }
  const enEntrenamiento = entrenamientoEnCurso && entrenamientoEnCurso.ejercicios.find(function (posible) {
    return posible.id === ejercicio.id;
  });
  if (!enEntrenamiento) {
    return;
  }
  // Aquí no se ve el aviso de "sin ejercicios" del entrenamiento: se avisa con uno breve
  if (entrenamientoEnCurso.ejercicios.length <= 1) {
    mostrarAvisoBreve("Un entrenamiento necesita al menos un ejercicio");
    return;
  }
  sacarDelEntrenamiento(enEntrenamiento);
}

// La dirección de "Crear ejercicio" para el destino actual
function direccionCrear() {
  if (destinoEjercicio.modo === "anadir") {
    return "entrenamiento-anadir-crear";
  }
  if (destinoEjercicio.modo === "reemplazar") {
    return "entrenamiento-reemplazar-crear-" + destinoEjercicio.numero;
  }
  return "nuevo-ejercicio";
}


// ============================================================
// AÑADIR EJERCICIO
// Una sola pantalla para todos los destinos (rutina, añadir o reemplazar).
// Al añadir uno, la pantalla sigue abierta para poder añadir varios;
// "Listo" (o "Volver") lleva de vuelta. Al reemplazar solo se elige uno,
// así que se vuelve sola al entrenamiento.
// ============================================================
const campoBuscar = document.getElementById("campo-buscar");

// Cuántos ejercicios salen en "Usados recientemente"
const NUMERO_RECIENTES = 5;

// El grupo muscular elegido en los filtros (null = "Todos")
let grupoElegido = null;

// Los grupos musculares de una lista de ejercicios, sin repetir y en el
// orden en que aparecen (el de ejercicios.js; los propios, al final)
function gruposDe(ejercicios) {
  const grupos = [];
  ejercicios.forEach(function (ejercicio) {
    if (!grupos.includes(ejercicio.grupo)) {
      grupos.push(ejercicio.grupo);
    }
  });
  return grupos;
}

// Los últimos ejercicios hechos en entrenamientos guardados, del más
// reciente al más antiguo, sin repetir. Solo los que salen en la lista.
function ejerciciosRecientes(ejercicios) {
  const entrenamientos = leerLista(CLAVE_ENTRENAMIENTOS).slice().sort(function (a, b) {
    return b.fecha.localeCompare(a.fecha); // Las fechas guardadas se pueden comparar como texto
  });

  const recientes = [];
  entrenamientos.forEach(function (entrenamiento) {
    entrenamiento.ejercicios.forEach(function (hecho) {
      const ejercicio = ejercicios.find(function (posible) {
        return posible.id === hecho.id;
      });
      if (ejercicio && !recientes.includes(ejercicio) && recientes.length < NUMERO_RECIENTES) {
        recientes.push(ejercicio);
      }
    });
  });
  return recientes;
}

// Para que dos toques rápidos en la misma fila no la marquen y desmarquen
// sin querer: después de cambiar una fila, se ignoran los toques en ese
// mismo ejercicio durante este tiempo (en milisegundos)
const ESPERA_ENTRE_TOQUES = 700;
let ultimoToque = { id: null, momento: 0 };

// Una fila de la lista: nombre, "grupo · medición" y "+" o "✓ Añadido".
// Funciona como un interruptor: si no está, al pulsarla se añade; si ya
// está, se quita. Se puede pulsar en cualquier parte de la fila.
function crearFilaEjercicio(ejercicio) {
  const yaAnadido = yaElegido(ejercicio.id);

  const fila = document.createElement("button");
  fila.className = "fila-ejercicio";
  fila.setAttribute("aria-pressed", String(yaAnadido));

  const textos = document.createElement("span");
  textos.className = "fila-textos";
  const nombre = document.createElement("span");
  nombre.className = "fila-nombre";
  nombre.textContent = ejercicio.nombre;
  const detalle = document.createElement("span");
  detalle.className = "fila-detalle";
  detalle.textContent = ejercicio.grupo + " · " + NOMBRES_MEDICION[ejercicio.medicion];
  textos.appendChild(nombre);
  textos.appendChild(detalle);

  // El aspecto de "+" y de "✓ Añadido" depende de aria-pressed (en estilos.css)
  const derecha = document.createElement("span");
  derecha.className = "fila-interruptor";
  derecha.textContent = yaAnadido ? "✓ Añadido" : "+";

  fila.appendChild(textos);
  fila.appendChild(derecha);
  fila.addEventListener("click", function () {
    const ahora = Date.now();
    if (ultimoToque.id === ejercicio.id && ahora - ultimoToque.momento < ESPERA_ENTRE_TOQUES) {
      return;
    }
    ultimoToque = { id: ejercicio.id, momento: ahora };
    alternarEjercicio(ejercicio);
  });
  return fila;
}

function pintarFilas(idLista, ejercicios) {
  const lista = document.getElementById(idLista);
  lista.innerHTML = "";
  ejercicios.forEach(function (ejercicio) {
    lista.appendChild(crearFilaEjercicio(ejercicio));
  });
}

// Los botones de filtro por grupo muscular: "Todos" y uno por grupo
function pintarFiltros() {
  const contenedor = document.getElementById("filtros-grupo");
  contenedor.innerHTML = "";
  [null].concat(gruposDe(ejerciciosDelBuscador())).forEach(function (grupo) {
    const boton = document.createElement("button");
    boton.className = "filtro";
    boton.textContent = grupo === null ? "Todos" : grupo;
    boton.setAttribute("aria-pressed", String(grupo === grupoElegido));
    boton.addEventListener("click", function () {
      grupoElegido = grupo;
      contenedor.querySelectorAll(".filtro").forEach(function (otro) {
        otro.setAttribute("aria-pressed", String(otro === boton));
      });
      pintarResultados();
    });
    contenedor.appendChild(boton);
  });
}

// Muestra los ejercicios del grupo elegido cuyo nombre o grupo contiene lo
// escrito. "Usados recientemente" solo sale con la lista completa.
function pintarResultados() {
  const escrito = campoBuscar.value.trim();
  const texto = normalizar(escrito);

  const ejercicios = ejerciciosDelBuscador().sort(function (a, b) {
    return a.nombre.localeCompare(b.nombre, "es");
  });
  const encontrados = ejercicios.filter(function (ejercicio) {
    return (grupoElegido === null || ejercicio.grupo === grupoElegido) &&
      (normalizar(ejercicio.nombre).includes(texto) || normalizar(ejercicio.grupo).includes(texto));
  });

  const recientes = texto === "" && grupoElegido === null ? ejerciciosRecientes(ejercicios) : [];
  pintarFilas("lista-recientes", recientes);
  document.getElementById("seccion-recientes").hidden = recientes.length === 0;

  pintarFilas("resultados-busqueda", encontrados);
  const tituloLista = document.getElementById("titulo-lista-completa");
  tituloLista.textContent = texto !== "" ? "Resultados" : (grupoElegido || "Todos los ejercicios");
  tituloLista.hidden = encontrados.length === 0;

  document.getElementById("busqueda-vacia").hidden = encontrados.length > 0;
  document.getElementById("boton-crear-buscado").textContent =
    escrito === "" ? "+ Crear ejercicio propio" : "+ Crear «" + escrito + "»";
}

// Al pulsar un ejercicio de la lista: lo añade o, si ya estaba, lo quita
function alternarEjercicio(ejercicio) {
  const yaEsta = yaElegido(ejercicio.id);

  if (destinoEjercicio.modo === "reemplazar") {
    if (yaEsta) {
      // Quitar uno aquí cambiaría el orden del entrenamiento y con él cuál
      // se reemplaza: para quitarlo, mejor su menú de tres puntos
      mostrarAvisoBreve("«" + ejercicio.nombre + "» ya está en el entrenamiento");
      return;
    }
    usarEjercicio(ejercicio);
    volver(); // Solo se reemplaza uno: de vuelta al entrenamiento
    return;
  }

  campoBuscar.blur(); // Cierra el teclado, para que se vea el aviso
  if (yaEsta) {
    dejarDeUsarEjercicio(ejercicio); // Puede preguntar antes, si tiene algo apuntado
  } else {
    usarEjercicio(ejercicio);
  }
  pintarResultados(); // La fila cambia entre "+" y "✓ Añadido"
}

// Al entrar en "Añadir ejercicio": búsqueda vacía, "Todos" y la lista completa
function abrirBuscador(destino) {
  destinoEjercicio = destino;
  const reemplazando = destino.modo === "reemplazar";
  document.getElementById("titulo-anadir").textContent =
    reemplazando ? "Reemplazar «" + ejercicioAReemplazar().nombre + "»" : "Añadir ejercicio";
  document.getElementById("boton-listo").hidden = reemplazando;

  campoBuscar.value = "";
  grupoElegido = null;
  pintarFiltros();
  pintarResultados();
  ajustarAlTeclado();
}

campoBuscar.addEventListener("input", pintarResultados);

// La tecla "Buscar" del teclado solo lo cierra (la lista ya está filtrada)
campoBuscar.addEventListener("keydown", function (evento) {
  if (evento.key === "Enter") {
    campoBuscar.blur();
  }
});

document.getElementById("boton-listo").addEventListener("click", volver);

// "+ Crear ejercicio propio" y "+ Crear «…»" abren el formulario (el
// segundo, con lo buscado ya puesto como nombre). Al crearlo se vuelve
// aquí, para seguir añadiendo. Al reemplazar, en cambio, el formulario
// sustituye a esta pantalla: al crearlo se vuelve directo al entrenamiento.
let nombrePropuesto = "";
function abrirCrearEjercicio(nombre) {
  nombrePropuesto = nombre;
  if (destinoEjercicio.modo === "reemplazar") {
    history.replaceState(history.state, "", "#" + direccionCrear());
    mostrarPantallaActual();
  } else {
    irA(direccionCrear());
  }
}

document.getElementById("boton-crear-propio").addEventListener("click", function () {
  abrirCrearEjercicio("");
});

document.getElementById("boton-crear-buscado").addEventListener("click", function () {
  abrirCrearEjercicio(campoBuscar.value.trim());
});

// El teclado del iPhone tapa la parte de abajo de la pantalla. Mientras está
// abierto, se esconde la barra fija de "Crear ejercicio propio", para que no
// tape la lista. Se sabe que está abierto porque la parte visible de la
// página (visualViewport) es mucho más baja que la ventana.
function ajustarAlTeclado() {
  const visible = window.visualViewport;
  const tecladoAbierto = Boolean(visible) && window.innerHeight - visible.height * visible.scale > 150;
  document.getElementById("barra-crear").hidden = tecladoAbierto;
}

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", ajustarAlTeclado);
}


// ============================================================
// CREAR EJERCICIO
// ============================================================
const formularioEjercicio = document.getElementById("formulario-ejercicio");
const campoNombreEjercicio = document.getElementById("nombre-ejercicio");
const campoGrupoEjercicio = document.getElementById("grupo-ejercicio");
const errorEjercicio = document.getElementById("error-ejercicio");

// Grupo de los ejercicios propios para los que no se elige ninguno
const GRUPO_SIN_ELEGIR = "Mis ejercicios";

// Los grupos musculares que se pueden elegir: los de la lista inicial
gruposDe(EJERCICIOS_BASE).forEach(function (grupo) {
  const opcion = document.createElement("option");
  opcion.value = grupo;
  opcion.textContent = grupo;
  campoGrupoEjercicio.appendChild(opcion);
});

// Al entrar en "Crear ejercicio": formulario en blanco (o con el nombre
// que se había buscado) y el botón según el destino
function abrirNuevoEjercicio(destino) {
  destinoEjercicio = destino;
  formularioEjercicio.reset();
  campoNombreEjercicio.value = nombrePropuesto;
  nombrePropuesto = "";
  errorEjercicio.hidden = true;

  document.getElementById("boton-crear-ejercicio").textContent =
    destino.modo === "reemplazar" ? "Guardar y reemplazar" : "Guardar y añadir";
}

formularioEjercicio.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const nombre = campoNombreEjercicio.value.trim();
  const medicion = formularioEjercicio.elements.medicion.value;

  if (nombre === "") {
    mostrarError(errorEjercicio, "Escribe un nombre para el ejercicio.");
    return;
  }

  const repetido = todosLosEjercicios().some(function (ejercicio) {
    return normalizar(ejercicio.nombre) === normalizar(nombre);
  });
  if (repetido) {
    mostrarError(errorEjercicio, "Ya existe un ejercicio con ese nombre. Búscalo en la lista.");
    return;
  }

  const nuevo = {
    id: "e" + Date.now(),
    nombre: nombre,
    grupo: campoGrupoEjercicio.value || GRUPO_SIN_ELEGIR,
    medicion: medicion
  };

  const misEjercicios = leerLista(CLAVE_MIS_EJERCICIOS);
  misEjercicios.push(nuevo);
  if (!guardarDatos(CLAVE_MIS_EJERCICIOS, misEjercicios)) {
    mostrarError(errorEjercicio, "No se ha podido guardar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  campoNombreEjercicio.blur(); // Cierra el teclado
  usarEjercicio(nuevo);
  volver(); // A "Añadir ejercicio" (o, al reemplazar, al entrenamiento)
});

campoNombreEjercicio.addEventListener("input", function () {
  errorEjercicio.hidden = true;
});


// ============================================================
// ENTRENAMIENTO EN CURSO
// Se guarda en el navegador cada vez que se cambia algo, para no
// perderlo si se recarga o se cierra la página.
// Mientras se entrena, cada serie guarda los textos tal cual se escriben.
// Al terminar, se pasan a números y se guardan solo las series hechas.
// ============================================================

// Los campos de cada serie, según cómo se mide el ejercicio
//   - decimales: si admite decimales (por ejemplo, 12,5 kg)
//   - puedeSerCero: si vale 0 (0 kg tiene sentido; 0 repeticiones, no)
const CAMPOS_SERIE = {
  "peso": [
    { nombre: "kg", titulo: "kg", decimales: true, puedeSerCero: true },
    { nombre: "reps", titulo: "Reps", decimales: false, puedeSerCero: false }
  ],
  "peso-corporal": [
    { nombre: "reps", titulo: "Reps", decimales: false, puedeSerCero: false }
  ],
  "tiempo": [
    { nombre: "segundos", titulo: "Segundos", decimales: false, puedeSerCero: false }
  ]
};

const SERIES_POR_DEFECTO = 3;

let entrenamientoEnCurso = leerEntrenamientoEnCurso();

function leerEntrenamientoEnCurso() {
  const guardado = leerDatos(CLAVE_ENTRENAMIENTO_EN_CURSO);
  return guardado && Array.isArray(guardado.ejercicios) ? guardado : null;
}

function camposDe(medicion) {
  return CAMPOS_SERIE[medicion] || CAMPOS_SERIE.peso;
}

// Una serie sin rellenar, con los campos que tocan: { hecha: false, kg: "", reps: "" }
function serieVacia(medicion) {
  const serie = { hecha: false };
  camposDe(medicion).forEach(function (campo) {
    serie[campo.nombre] = "";
  });
  return serie;
}

// Guarda el entrenamiento en curso. Si el navegador no deja, lo avisa en pantalla.
function guardarEntrenamientoEnCurso() {
  const guardado = guardarDatos(CLAVE_ENTRENAMIENTO_EN_CURSO, entrenamientoEnCurso);
  document.getElementById("error-autoguardado").hidden = guardado;
}

function descartarEntrenamientoEnCurso() {
  olvidarDeshacer();
  entrenamientoEnCurso = null;
  borrarDatos(CLAVE_ENTRENAMIENTO_EN_CURSO);
}

// 12.5 → "12,5"
function formatoNumero(numero) {
  return String(numero).replace(".", ",");
}

// Pasa un texto escrito a número: "12,5" → 12.5. Si no es un número válido, devuelve null.
function leerNumero(texto, decimales) {
  const limpio = texto.trim().replace(",", ".");
  const formato = decimales ? /^\d+(\.\d+)?$/ : /^\d+$/;
  return formato.test(limpio) ? Number(limpio) : null;
}

// Texto de una serie guardada: "40 kg x 10", "12 repeticiones", "30 segundos"
function textoSerie(serie, medicion) {
  if (medicion === "peso-corporal") {
    return serie.reps === 1 ? "1 repetición" : serie.reps + " repeticiones";
  }
  if (medicion === "tiempo") {
    return serie.segundos === 1 ? "1 segundo" : serie.segundos + " segundos";
  }
  return formatoNumero(serie.kg) + " kg x " + serie.reps;
}

// Texto corto de una serie guardada, para la columna "Anterior":
// "40 × 10", "× 12", "45 s"
function textoSerieCorto(serie, medicion) {
  if (medicion === "peso-corporal") {
    return "× " + serie.reps;
  }
  if (medicion === "tiempo") {
    return serie.segundos + " s";
  }
  return formatoNumero(serie.kg) + " × " + serie.reps;
}

// Lo que se hizo la última vez con un ejercicio, en el entrenamiento
// guardado más reciente que lo tenga (aunque fuera con otra rutina):
//   { medicion: "peso", series: [{ numero: 1, kg: 40, reps: 10 }, ...], nota: "Subir peso" }
// (nota es "" si no se escribió ninguna). null si nunca se hizo.
// El entrenamiento en curso nunca cuenta.
function ultimaVez(idEjercicio, entrenamientos) {
  for (let i = entrenamientos.length - 1; i >= 0; i--) {
    if (entrenamientoEnCurso && entrenamientos[i].id === entrenamientoEnCurso.id) {
      continue;
    }
    const ejercicio = entrenamientos[i].ejercicios.find(function (hecho) {
      return hecho.id === idEjercicio;
    });
    if (ejercicio && ejercicio.series.length > 0) {
      return { medicion: ejercicio.medicion, series: ejercicio.series, nota: ejercicio.nota || "" };
    }
  }
  return null;
}

// Lo de la última vez se calcula una sola vez por ejercicio en cada
// entrenamiento (al empezarlo o retomarlo, y al añadir un ejercicio) y se
// recuerda aquí. Así no cambia mientras se rellena.
let anterioresCalculados = { idEntrenamiento: null, porEjercicio: new Map() };

function anteriorDe(idEjercicio) {
  if (anterioresCalculados.idEntrenamiento !== entrenamientoEnCurso.id) {
    anterioresCalculados = { idEntrenamiento: entrenamientoEnCurso.id, porEjercicio: new Map() };
  }
  const recordados = anterioresCalculados.porEjercicio;
  if (!recordados.has(idEjercicio)) {
    recordados.set(idEjercicio, ultimaVez(idEjercicio, leerLista(CLAVE_ENTRENAMIENTOS)));
  }
  return recordados.get(idEjercicio);
}

// Texto de la columna "Anterior" para la serie número "numero": lo que se
// hizo en la serie con ese mismo número la última vez, o "—" si no hay
function textoAnterior(anterior, numero) {
  const serie = anterior && anterior.series.find(function (hecha) {
    return hecha.numero === numero;
  });
  return serie ? textoSerieCorto(serie, anterior.medicion) : "—";
}

// Un ejercicio listo para apuntar en el entrenamiento: copia del nombre y
// la medición, 3 series vacías y sin nota
function ejercicioParaEntrenar(ejercicio) {
  const series = [];
  for (let i = 0; i < SERIES_POR_DEFECTO; i++) {
    series.push(serieVacia(ejercicio.medicion));
  }
  return { id: ejercicio.id, nombre: ejercicio.nombre, medicion: ejercicio.medicion, series: series, nota: "" };
}

// Rellena la pantalla "¿Qué rutina vas a hacer?"
function pintarElegirRutina() {
  pintarListaRutinas("entrenar-predeterminadas", RUTINAS_PREDETERMINADAS, empezarEntrenamiento);

  const misRutinas = leerLista(CLAVE_MIS_RUTINAS);
  pintarListaRutinas("entrenar-mias", misRutinas, empezarEntrenamiento);
  document.getElementById("entrenar-mias-vacio").hidden = misRutinas.length > 0;
}

// Empieza un entrenamiento con una rutina. Se copian los nombres de la
// rutina y de los ejercicios, para que el entrenamiento no cambie aunque
// después se edite o se borre la rutina.
function empezarEntrenamiento(rutina) {
  if (entrenamientoEnCurso) {
    const seguro = confirm("Tienes un entrenamiento sin terminar («" + entrenamientoEnCurso.rutina.nombre + "»). ¿Quieres descartarlo y empezar uno nuevo?");
    if (!seguro) {
      return;
    }
  }

  const ejercicios = [];
  rutina.ejercicios.forEach(function (id) {
    const ejercicio = buscarEjercicio(id);
    if (!ejercicio) {
      return; // Un ejercicio que ya no existe no se puede apuntar
    }
    ejercicios.push(ejercicioParaEntrenar(ejercicio));
  });

  if (ejercicios.length === 0) {
    mostrarAvisoBreve("Esta rutina no tiene ejercicios");
    return;
  }

  entrenamientoEnCurso = {
    id: "t" + Date.now(),
    inicio: new Date().toISOString(),
    rutina: { nombre: rutina.nombre },
    ejercicios: ejercicios
  };
  guardarEntrenamientoEnCurso();

  // Se sustituye la pantalla de elegir rutina por la del entrenamiento:
  // así "Volver" lleva al inicio, no a elegir rutina otra vez.
  history.replaceState(history.state, "", "#entrenamiento");
  mostrarPantallaActual();
}

// Rellena la pantalla del entrenamiento en curso
function pintarEntrenamiento() {
  document.getElementById("entreno-nombre").textContent = entrenamientoEnCurso.rutina.nombre;
  actualizarCronometro();

  const contenedor = document.getElementById("entreno-ejercicios");
  contenedor.innerHTML = "";
  menuAbierto = null;
  let bloqueDestacado = null;
  entrenamientoEnCurso.ejercicios.forEach(function (ejercicio) {
    const bloque = crearBloqueEjercicio(ejercicio);
    if (ejercicio === ejercicioDestacado) {
      bloqueDestacado = bloque;
    }
    contenedor.appendChild(bloque);
  });

  document.getElementById("error-entreno").hidden = true;
  document.getElementById("aviso-sin-ejercicios").hidden = true;

  // Al volver de añadir o reemplazar un ejercicio, se lleva la vista hasta él
  ejercicioDestacado = null;
  if (bloqueDestacado) {
    bloqueDestacado.scrollIntoView({ block: "center" });
  }
}

// ---------- Cronómetro ----------
// No cuenta segundos uno a uno: calcula cada vez el tiempo que ha pasado
// desde la hora de inicio guardada en el entrenamiento. Así es correcto
// aunque se bloquee el móvil, se cambie de aplicación o se recargue.
// Solo cambia su propio texto, sin volver a dibujar la pantalla, para
// no cerrar el teclado ni borrar lo que se está escribiendo.

const textoCronometro = document.getElementById("cronometro-tiempo");
let temporizadorCronometro = null;

// Segundos que han pasado desde una fecha guardada (0 si no se puede saber)
function segundosDesde(fechaInicio) {
  const segundos = Math.floor((Date.now() - Date.parse(fechaInicio)) / 1000);
  return segundos > 0 ? segundos : 0; // NaN > 0 es false
}

// 754 → "12:34"; 3920 → "1:05:20"
function textoTiempo(segundos) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = segundos % 60;
  if (horas === 0) {
    return minutos + ":" + dosCifras(resto);
  }
  return horas + ":" + dosCifras(minutos) + ":" + dosCifras(resto);
}

// Pone el tiempo en el cronómetro y programa la siguiente vez
function actualizarCronometro() {
  clearTimeout(temporizadorCronometro);
  if (!entrenamientoEnCurso) {
    return;
  }
  const texto = textoTiempo(segundosDesde(entrenamientoEnCurso.inicio));
  if (textoCronometro.textContent !== texto) {
    textoCronometro.textContent = texto;
  }
  // La próxima vez, justo cuando cambie el segundo
  const milisegundos = Date.now() - Date.parse(entrenamientoEnCurso.inicio);
  const espera = milisegundos > 0 ? 1000 - (milisegundos % 1000) : 1000;
  temporizadorCronometro = setTimeout(actualizarCronometro, espera);
}

function detenerCronometro() {
  clearTimeout(temporizadorCronometro);
  temporizadorCronometro = null;
}

// Lo que pasa cada vez que se escribe algo o se marca una casilla
function alCambiarEntrenamiento() {
  guardarEntrenamientoEnCurso();
  document.getElementById("error-entreno").hidden = true;
  document.getElementById("aviso-sin-ejercicios").hidden = true;
}

// ---------- Cambiar los ejercicios de este entrenamiento ----------
// Añadir, quitar y reemplazar cambian solo el entrenamiento en curso
// (que se guarda solo, como todo lo demás). La rutina no se toca.

// El ejercicio recién añadido o puesto en lugar de otro, para llevar la vista hasta él
let ejercicioDestacado = null;

// Si una serie tiene algo: marcada como hecha o con algún dato escrito
function serieTieneDatos(serie, campos) {
  return serie.hecha || campos.some(function (campo) {
    return (serie[campo.nombre] || "").trim() !== "";
  });
}

// Si un ejercicio tiene algo apuntado: alguna serie con datos, o una nota
function tieneAlgoApuntado(ejercicio) {
  const campos = camposDe(ejercicio.medicion);
  return (ejercicio.nota || "").trim() !== "" || ejercicio.series.some(function (serie) {
    return serieTieneDatos(serie, campos);
  });
}

// "Deshacer" en el entrenamiento: solo actúa si sigue siendo el mismo
// entrenamiento (no se ha terminado ni cancelado); después se guarda
function deshacerEnEntrenamiento(entrenamiento, cambio) {
  return function () {
    if (entrenamientoEnCurso === entrenamiento) {
      cambio(entrenamiento.ejercicios);
      alCambiarEntrenamiento();
    }
  };
}

// Pone un ejercicio en el entrenamiento, con series vacías: al final, o en
// el sitio del que se reemplaza (según destinoEjercicio).
// "Deshacer" lo quita o, si se reemplazó, devuelve el de antes tal cual
// estaba (con sus series y su nota, porque se guarda el mismo ejercicio).
function ponerEnEntrenamiento(ejercicio) {
  const nuevo = ejercicioParaEntrenar(ejercicio);

  if (destinoEjercicio.modo === "reemplazar") {
    const reemplazado = ejercicioAReemplazar();
    if (!reemplazado) {
      return;
    }
    entrenamientoEnCurso.ejercicios[destinoEjercicio.numero - 1] = nuevo;
    mostrarAvisoBreve("«" + reemplazado.nombre + "» reemplazado por «" + nuevo.nombre + "»",
      deshacerEnEntrenamiento(entrenamientoEnCurso, function (ejercicios) {
        const posicion = ejercicios.indexOf(nuevo);
        if (posicion >= 0) {
          ejercicios[posicion] = reemplazado;
          ejercicioDestacado = reemplazado;
        }
      }));
  } else {
    entrenamientoEnCurso.ejercicios.push(nuevo);
    mostrarAvisoBreve("Añadido: " + nuevo.nombre,
      deshacerEnEntrenamiento(entrenamientoEnCurso, function (ejercicios) {
        const posicion = ejercicios.indexOf(nuevo);
        if (posicion >= 0 && ejercicios.length > 1) {
          ejercicios.splice(posicion, 1);
        }
      }));
  }

  ejercicioDestacado = nuevo;
  guardarEntrenamientoEnCurso();
}

// Saca un ejercicio del entrenamiento. Si tiene algo apuntado, pregunta
// antes. "Deshacer" lo devuelve a su sitio tal cual estaba (series y nota).
// Lo usan el menú de tres puntos y "Añadir ejercicio" (al desmarcarlo).
// Quien la llama comprueba antes que no es el último.
function sacarDelEntrenamiento(ejercicio) {
  const ejercicios = entrenamientoEnCurso.ejercicios;
  const posicion = ejercicios.indexOf(ejercicio);
  if (posicion < 0) {
    return;
  }

  if (tieneAlgoApuntado(ejercicio) &&
      !confirm("«" + ejercicio.nombre + "» tiene series o una nota apuntadas. Si lo quitas, se perderán. ¿Quitarlo del entrenamiento?")) {
    return;
  }

  ejercicios.splice(posicion, 1);
  alCambiarEntrenamiento();
  mostrarAvisoBreve("Quitado: " + ejercicio.nombre,
    deshacerEnEntrenamiento(entrenamientoEnCurso, function (lista) {
      if (!lista.includes(ejercicio)) {
        lista.splice(Math.min(posicion, lista.length), 0, ejercicio);
        ejercicioDestacado = ejercicio;
      }
    }));
}

// "Quitar" del menú de tres puntos.
// El último no se puede quitar: un entrenamiento necesita al menos un ejercicio.
function quitarEjercicio(ejercicio) {
  if (entrenamientoEnCurso.ejercicios.length <= 1) {
    const aviso = document.getElementById("aviso-sin-ejercicios");
    aviso.hidden = false;
    aviso.scrollIntoView({ block: "nearest" });
    return;
  }
  sacarDelEntrenamiento(ejercicio);
  pintarEntrenamiento();
}

// "Reemplazar": si tiene algo apuntado, avisa de que se perderá; después
// abre el buscador para elegir el ejercicio que irá en su lugar
function reemplazarEjercicio(ejercicio) {
  const posicion = entrenamientoEnCurso.ejercicios.indexOf(ejercicio);
  if (posicion < 0) {
    return;
  }

  if (tieneAlgoApuntado(ejercicio) &&
      !confirm("«" + ejercicio.nombre + "» tiene series o una nota apuntadas. Si lo reemplazas, se perderán. ¿Elegir otro ejercicio en su lugar?")) {
    return;
  }

  irA("entrenamiento-reemplazar-buscar-" + (posicion + 1));
}

// El menú de tres puntos de un ejercicio. Solo hay uno abierto a la vez,
// y se cierra al pulsar en cualquier otro sitio.
let menuAbierto = null; // { menu, boton }

function cerrarMenuEjercicio() {
  if (menuAbierto) {
    menuAbierto.menu.hidden = true;
    menuAbierto.boton.setAttribute("aria-expanded", "false");
    menuAbierto = null;
  }
}

document.addEventListener("click", function (evento) {
  if (menuAbierto && !menuAbierto.menu.contains(evento.target) && !menuAbierto.boton.contains(evento.target)) {
    cerrarMenuEjercicio();
  }
});

// El aviso de "no puedes quedarte sin ejercicios" ofrece añadir uno o cancelar
document.getElementById("boton-sin-ejercicios-anadir").addEventListener("click", function () {
  document.getElementById("aviso-sin-ejercicios").hidden = true;
  irA("entrenamiento-anadir-buscar");
});

document.getElementById("boton-sin-ejercicios-cancelar").addEventListener("click", cancelarEntrenamiento);

const LARGO_MAXIMO_NOTA = 300;

// Ejercicios con la nota desplegada aunque esté vacía (porque se pulsó "Nota").
// Así sigue abierta al volver a dibujar el bloque (al añadir o quitar una serie).
const notasAbiertas = new WeakSet();

// El bloque de un ejercicio: nombre con el botón "Nota", la nota de la
// última vez, la nota de hoy (si está desplegada), filas de series (con
// la columna "Anterior") y botones
function crearBloqueEjercicio(ejercicio) {
  const bloque = document.createElement("div");
  bloque.className = "bloque-ejercicio";

  const cabecera = document.createElement("div");
  cabecera.className = "cabecera-bloque";
  const titulo = document.createElement("h3");
  titulo.className = "bloque-titulo";
  titulo.textContent = ejercicio.nombre;
  const botonNota = crearBotonPequeno("boton-nota", "Nota", "Nota de " + ejercicio.nombre, function () {
    const abrir = zonaNota.hidden;
    zonaNota.hidden = !abrir;
    botonNota.setAttribute("aria-expanded", String(abrir));
    if (abrir) {
      notasAbiertas.add(ejercicio);
      campoNota.focus();
    } else {
      notasAbiertas.delete(ejercicio);
    }
  });
  // Botón de tres puntos: abre el menú con "Reemplazar" y "Quitar"
  const botonMenu = crearBotonPequeno("boton-menu-ejercicio", "⋯", "Más opciones de " + ejercicio.nombre, function () {
    const abrir = menu.hidden;
    cerrarMenuEjercicio();
    if (abrir) {
      menu.hidden = false;
      botonMenu.setAttribute("aria-expanded", "true");
      menuAbierto = { menu: menu, boton: botonMenu };
    }
  });
  botonMenu.setAttribute("aria-expanded", "false");

  cabecera.appendChild(titulo);
  cabecera.appendChild(botonNota);
  cabecera.appendChild(botonMenu);
  bloque.appendChild(cabecera);

  const menu = document.createElement("div");
  menu.className = "menu-ejercicio";
  menu.hidden = true;
  menu.appendChild(crearBotonPequeno("boton-opcion", "Reemplazar", "Reemplazar " + ejercicio.nombre, function () {
    cerrarMenuEjercicio();
    reemplazarEjercicio(ejercicio);
  }));
  menu.appendChild(crearBotonPequeno("boton-peligro", "Quitar", "Quitar " + ejercicio.nombre + " del entrenamiento", function () {
    cerrarMenuEjercicio();
    quitarEjercicio(ejercicio);
  }));
  bloque.appendChild(menu);

  const anterior = anteriorDe(ejercicio.id);
  if (anterior && anterior.nota) {
    const notaAnterior = document.createElement("p");
    notaAnterior.className = "ultima-nota";
    notaAnterior.textContent = "Nota de la última vez: " + anterior.nota;
    bloque.appendChild(notaAnterior);
  }

  // La nota: un campo de texto de hasta 300 caracteres, con contador.
  // Se ve desplegada si ya tiene algo escrito o si se abrió con "Nota".
  const zonaNota = document.createElement("div");
  zonaNota.className = "zona-nota";
  const campoNota = document.createElement("textarea");
  campoNota.className = "campo-nota";
  campoNota.rows = 3;
  campoNota.maxLength = LARGO_MAXIMO_NOTA;
  campoNota.placeholder = "Por ejemplo: subir peso la próxima vez, molestia en el hombro…";
  campoNota.value = ejercicio.nota || "";
  campoNota.setAttribute("aria-label", "Nota de " + ejercicio.nombre);
  const contador = document.createElement("p");
  contador.className = "contador-nota";
  function actualizarContador() {
    contador.textContent = campoNota.value.length + "/" + LARGO_MAXIMO_NOTA;
  }
  actualizarContador();
  campoNota.addEventListener("input", function () {
    ejercicio.nota = campoNota.value.slice(0, LARGO_MAXIMO_NOTA);
    actualizarContador();
    alCambiarEntrenamiento();
  });
  zonaNota.appendChild(campoNota);
  zonaNota.appendChild(contador);
  zonaNota.hidden = !(notasAbiertas.has(ejercicio) || campoNota.value !== "");
  botonNota.setAttribute("aria-expanded", String(!zonaNota.hidden));
  bloque.appendChild(zonaNota);

  const campos = camposDe(ejercicio.medicion);
  bloque.appendChild(crearCabeceraSeries(campos));
  const mejorDeAntes = mejorSerieGuardada(ejercicio.id, ejercicio.medicion);
  const filas = ejercicio.series.map(function (serie, posicion) {
    const fila = crearFilaSerie(serie, posicion + 1, campos, textoAnterior(anterior, posicion + 1), actualizarRecord);
    bloque.appendChild(fila);
    return fila;
  });
  actualizarRecord();

  // Muestra "Récord" en la serie que lo sea y lo esconde en las demás.
  // Se llama al marcar o desmarcar una serie y al cambiar sus números.
  function actualizarRecord() {
    const record = posicionDelRecord(ejercicio, mejorDeAntes);
    filas.forEach(function (fila, posicion) {
      fila.querySelector(".marca-record").hidden = posicion !== record;
    });
  }

  // Vuelve a dibujar solo este bloque (al añadir o quitar una serie)
  function repintar() {
    bloque.replaceWith(crearBloqueEjercicio(ejercicio));
  }

  const botones = document.createElement("div");
  botones.className = "botones-series";

  const anadir = crearBotonPequeno("boton-serie", "+ Añadir serie", "Añadir serie", function () {
    ejercicio.series.push(serieVacia(ejercicio.medicion));
    alCambiarEntrenamiento();
    repintar();
  });

  const quitar = crearBotonPequeno("boton-serie", "− Quitar serie", "Quitar la última serie", function () {
    const ultima = ejercicio.series[ejercicio.series.length - 1];
    if (serieTieneDatos(ultima, campos) && !confirm("La serie " + ejercicio.series.length + " tiene datos apuntados. ¿Quitarla?")) {
      return;
    }
    ejercicio.series.pop();
    alCambiarEntrenamiento();
    repintar();
  });
  quitar.disabled = ejercicio.series.length <= 1;

  botones.appendChild(anadir);
  botones.appendChild(quitar);
  bloque.appendChild(botones);
  return bloque;
}

// Fila de títulos encima de las series: "Serie | Anterior | kg | Reps | Hecha"
function crearCabeceraSeries(campos) {
  const fila = document.createElement("div");
  fila.className = "fila-serie cabecera-series campos-" + campos.length;
  ["Serie", "Anterior"].concat(campos.map(function (campo) { return campo.titulo; }), ["Hecha"]).forEach(function (texto) {
    const celda = document.createElement("span");
    celda.textContent = texto;
    fila.appendChild(celda);
  });
  return fila;
}

// En qué posición está la serie que es un récord nuevo, o -1 si no hay.
// Es la mejor de las hechas hoy, si supera a la mejor de los entrenamientos
// guardados (la misma regla que en "Progreso": esMejorSerie). La primera
// vez que se hace un ejercicio no hay récord: no hay nada con que comparar.
function posicionDelRecord(ejercicio, mejorDeAntes) {
  if (!mejorDeAntes) {
    return -1;
  }
  const campos = camposDe(ejercicio.medicion);
  let mejor = mejorDeAntes;
  let posicionMejor = -1;
  ejercicio.series.forEach(function (serie, posicion) {
    const numeros = serie.hecha ? convertirSerie(serie, campos) : null;
    if (numeros && esSerieCompleta(numeros, ejercicio.medicion) && esMejorSerie(numeros, mejor, ejercicio.medicion)) {
      mejor = numeros;
      posicionMejor = posicion;
    }
  });
  return posicionMejor;
}

// Una fila de serie: número, lo de la última vez ("40 × 10" o "—"),
// campos para escribir, casilla de "hecha" y la marca "Récord" (escondida).
// Cada vez que se cambia algo de la serie se llama a alCambiar.
function crearFilaSerie(serie, numero, campos, anterior, alCambiar) {
  const fila = document.createElement("div");
  fila.className = "fila-serie campos-" + campos.length;
  fila.classList.toggle("serie-hecha", serie.hecha);

  const numeroSerie = document.createElement("span");
  numeroSerie.className = "numero-serie";
  numeroSerie.textContent = numero;
  fila.appendChild(numeroSerie);

  const celdaAnterior = document.createElement("span");
  celdaAnterior.className = "serie-anterior";
  celdaAnterior.textContent = anterior;
  celdaAnterior.setAttribute("aria-label", anterior === "—" ? "Serie " + numero + ", sin datos de la última vez" : "Serie " + numero + ", la última vez: " + anterior);
  fila.appendChild(celdaAnterior);

  campos.forEach(function (campo) {
    const entrada = document.createElement("input");
    entrada.className = "campo-serie";
    entrada.type = "text";
    // inputmode hace que el móvil muestre el teclado de números
    entrada.inputMode = campo.decimales ? "decimal" : "numeric";
    entrada.autocomplete = "off";
    entrada.value = serie[campo.nombre] || "";
    entrada.setAttribute("aria-label", "Serie " + numero + ", " + campo.titulo);
    entrada.addEventListener("input", function () {
      serie[campo.nombre] = entrada.value;
      alCambiarEntrenamiento();
      alCambiar();
    });
    fila.appendChild(entrada);
  });

  // La casilla va dentro de una etiqueta grande, para que sea fácil de pulsar
  const etiqueta = document.createElement("label");
  etiqueta.className = "casilla-hecha";
  const casilla = document.createElement("input");
  casilla.type = "checkbox";
  casilla.checked = serie.hecha;
  casilla.setAttribute("aria-label", "Serie " + numero + " hecha");
  casilla.addEventListener("change", function () {
    serie.hecha = casilla.checked;
    fila.classList.toggle("serie-hecha", serie.hecha);
    alCambiarEntrenamiento();
    alCambiar();
  });
  etiqueta.appendChild(casilla);
  fila.appendChild(etiqueta);

  const marcaRecord = document.createElement("span");
  marcaRecord.className = "marca-record";
  marcaRecord.textContent = "Récord";
  marcaRecord.hidden = true;
  fila.appendChild(marcaRecord);

  return fila;
}

// Pasa los textos de una serie a números: { kg: 40, reps: 10 }.
// Devuelve null si falta algún dato o no es un número válido.
function convertirSerie(serie, campos) {
  const numeros = {};
  for (const campo of campos) {
    const numero = leerNumero(serie[campo.nombre] || "", campo.decimales);
    if (numero === null || (numero === 0 && !campo.puedeSerCero)) {
      return null;
    }
    numeros[campo.nombre] = numero;
  }
  return numeros;
}

// "Terminar entrenamiento": comprueba los datos, guarda solo las series
// hechas y muestra el resumen
function terminarEntrenamiento() {
  if (!entrenamientoEnCurso) {
    return; // Evita guardarlo dos veces con un doble toque
  }

  const error = document.getElementById("error-entreno");
  const ejerciciosHechos = [];
  let haySeriesSinMarcar = false;
  const notasSinGuardar = []; // Nombres de ejercicios con nota pero sin series hechas

  for (const ejercicio of entrenamientoEnCurso.ejercicios) {
    const campos = camposDe(ejercicio.medicion);
    const seriesHechas = [];

    for (const [posicion, serie] of ejercicio.series.entries()) {
      if (!serie.hecha) {
        const tieneDatos = campos.some(function (campo) {
          return (serie[campo.nombre] || "").trim() !== "";
        });
        if (tieneDatos) {
          haySeriesSinMarcar = true;
        }
        continue;
      }

      const numeros = convertirSerie(serie, campos);
      if (!numeros) {
        mostrarError(error, "Revisa «" + ejercicio.nombre + "»: hay una serie marcada como hecha con datos que faltan o que no son números.");
        return;
      }
      numeros.numero = posicion + 1; // Su número en la tabla, aunque alguna de antes no se hiciera
      seriesHechas.push(numeros);
    }

    const nota = (ejercicio.nota || "").trim();
    if (seriesHechas.length > 0) {
      ejerciciosHechos.push({ id: ejercicio.id, nombre: ejercicio.nombre, medicion: ejercicio.medicion, series: seriesHechas, nota: nota });
    } else if (nota !== "") {
      notasSinGuardar.push(ejercicio.nombre); // Sin series hechas, el ejercicio (y su nota) no se guarda
    }
  }

  if (ejerciciosHechos.length === 0) {
    mostrarError(error, "Marca como hecha al menos una serie (la casilla de la derecha). Si no quieres guardar nada, pulsa «Cancelar entrenamiento».");
    return;
  }

  const avisos = [];
  if (haySeriesSinMarcar) {
    avisos.push("Hay series con datos que no están marcadas como hechas. Esas no se guardarán.");
  }
  if (notasSinGuardar.length > 0) {
    avisos.push("La nota de «" + notasSinGuardar.join("», «") + "» no se guardará, porque ese ejercicio no tiene ninguna serie hecha.");
  }
  if (avisos.length > 0 && !confirm(avisos.join("\n\n") + "\n\n¿Terminar igualmente?")) {
    return;
  }

  // Antes de guardar, se pregunta la duración (por si hay que corregirla)
  pedirDuracion(ejerciciosHechos);
}

// Guarda el entrenamiento terminado, con la duración ya elegida, y muestra el resumen
function guardarEntrenamientoTerminado(ejerciciosHechos, duracion) {
  const error = document.getElementById("error-entreno");
  const entrenamiento = {
    id: entrenamientoEnCurso.id,
    fecha: new Date().toISOString(),
    inicio: entrenamientoEnCurso.inicio,
    duracion: duracion,
    rutina: { nombre: entrenamientoEnCurso.rutina.nombre },
    ejercicios: ejerciciosHechos
  };

  const entrenamientos = leerLista(CLAVE_ENTRENAMIENTOS);
  entrenamientos.push(entrenamiento);
  if (!guardarDatos(CLAVE_ENTRENAMIENTOS, entrenamientos)) {
    mostrarError(error, "No se ha podido guardar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  descartarEntrenamientoEnCurso();

  // Se sustituye la pantalla del entrenamiento por la del resumen
  history.replaceState(history.state, "", "#resumen-" + entrenamiento.id);
  mostrarPantallaActual();
}

document.getElementById("boton-terminar-entreno").addEventListener("click", terminarEntrenamiento);

// ---------- Corregir la duración antes de guardar ----------
// Al terminar sale una ventana con la duración (horas y minutos) ya
// rellenada con el tiempo del cronómetro. Si no se toca, se guarda el
// tiempo exacto; si se cambia, se guarda lo escrito.

const ventanaDuracion = document.getElementById("ventana-duracion");
const campoHoras = document.getElementById("duracion-horas");
const campoMinutos = document.getElementById("duracion-minutos");

// Lo que se va a guardar mientras la ventana está abierta
let pendienteDeGuardar = null;

function pedirDuracion(ejerciciosHechos) {
  const segundos = segundosDesde(entrenamientoEnCurso.inicio);
  campoHoras.value = String(Math.floor(segundos / 3600));
  campoMinutos.value = String(Math.floor((segundos % 3600) / 60));
  pendienteDeGuardar = { ejercicios: ejerciciosHechos, segundos: segundos, horas: campoHoras.value, minutos: campoMinutos.value };
  document.getElementById("error-duracion").hidden = true;
  ventanaDuracion.showModal();
}

// "Guardar entrenamiento" (dentro de la ventana)
document.getElementById("boton-guardar-duracion").addEventListener("click", function () {
  if (!pendienteDeGuardar || !entrenamientoEnCurso) {
    return; // Evita guardarlo dos veces con un doble toque
  }

  let duracion = pendienteDeGuardar.segundos;
  const cambiada = campoHoras.value.trim() !== pendienteDeGuardar.horas || campoMinutos.value.trim() !== pendienteDeGuardar.minutos;
  if (cambiada) {
    // Un campo vacío cuenta como 0
    const horas = leerNumero(campoHoras.value.trim() || "0", false);
    const minutos = leerNumero(campoMinutos.value.trim() || "0", false);
    const error = document.getElementById("error-duracion");
    if (horas === null || minutos === null || horas > 23 || minutos > 59) {
      mostrarError(error, "Escribe las horas (de 0 a 23) y los minutos (de 0 a 59) con números.");
      return;
    }
    if (horas === 0 && minutos === 0) {
      mostrarError(error, "La duración tiene que ser de al menos 1 minuto.");
      return;
    }
    duracion = horas * 3600 + minutos * 60;
  }

  const ejercicios = pendienteDeGuardar.ejercicios;
  ventanaDuracion.close();
  guardarEntrenamientoTerminado(ejercicios, duracion);
});

// "Seguir entrenando": cierra la ventana sin guardar nada
document.getElementById("boton-cerrar-duracion").addEventListener("click", function () {
  ventanaDuracion.close();
});

ventanaDuracion.addEventListener("close", function () {
  pendienteDeGuardar = null;
});

// "Cancelar entrenamiento" pregunta antes de tirar lo apuntado
function cancelarEntrenamiento() {
  const seguro = confirm("¿Seguro que quieres cancelar el entrenamiento? Se perderá todo lo que has apuntado.");
  if (!seguro) {
    return;
  }
  descartarEntrenamientoEnCurso();
  volver();
}

document.getElementById("boton-cancelar-entreno").addEventListener("click", cancelarEntrenamiento);


// ============================================================
// HISTORIAL Y DETALLE DE UN ENTRENAMIENTO GUARDADO
// El detalle usa la misma pantalla que el resumen que sale al terminar.
// ============================================================

// Fecha en español y fácil de leer: "martes 20 de octubre".
// Si no es de este año, se añade el año: "lunes 3 de marzo de 2025".
function fechaLegible(fecha) {
  const diaSemana = fecha.toLocaleDateString("es-ES", { weekday: "long" });
  const mes = fecha.toLocaleDateString("es-ES", { month: "long" });
  let texto = diaSemana + " " + fecha.getDate() + " de " + mes;
  if (fecha.getFullYear() !== new Date().getFullYear()) {
    texto += " de " + fecha.getFullYear();
  }
  return texto;
}

// Fecha con la primera letra en mayúscula, para los títulos: "Martes 20 de octubre"
function fechaLegibleTitulo(fecha) {
  const texto = fechaLegible(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// "1 serie", "12 series": las series hechas en todo el entrenamiento
function textoSeries(entrenamiento) {
  const total = entrenamiento.ejercicios.reduce(function (suma, ejercicio) {
    return suma + ejercicio.series.length;
  }, 0);
  return total === 1 ? "1 serie" : total + " series";
}

// Si un entrenamiento guardado tiene duración (si no se pudo saber, es null)
function tieneDuracion(entrenamiento) {
  return typeof entrenamiento.duracion === "number";
}

// Duración guardada, en texto: "menos de 1 min", "45 min", "1 h 5 min"
function textoDuracion(segundos) {
  const minutosTotales = Math.floor(segundos / 60);
  if (minutosTotales < 1) {
    return "menos de 1 min";
  }
  const horas = Math.floor(minutosTotales / 60);
  const minutos = minutosTotales % 60;
  if (horas === 0) {
    return minutos + " min";
  }
  return minutos === 0 ? horas + " h" : horas + " h " + minutos + " min";
}

// Rellena la pantalla "Historial": una tarjeta por entrenamiento, del más reciente al más antiguo
function pintarHistorial() {
  const entrenamientos = leerLista(CLAVE_ENTRENAMIENTOS).slice().sort(function (a, b) {
    return b.fecha.localeCompare(a.fecha); // Las fechas guardadas se pueden comparar como texto
  });

  const lista = document.getElementById("lista-historial");
  lista.innerHTML = "";
  entrenamientos.forEach(function (entrenamiento) {
    const partes = [entrenamiento.rutina.nombre, textoCantidad(entrenamiento), textoSeries(entrenamiento)];
    if (tieneDuracion(entrenamiento)) {
      partes.push(textoDuracion(entrenamiento.duracion));
    }
    const subtitulo = partes.join(" · ");
    const tarjeta = crearTarjeta(fechaLegibleTitulo(new Date(entrenamiento.fecha)), subtitulo, crearFlecha());
    tarjeta.addEventListener("click", function () {
      irA("historial-" + entrenamiento.id);
    });
    lista.appendChild(tarjeta);
  });

  document.getElementById("historial-vacio").hidden = entrenamientos.length > 0;
}

// El entrenamiento que se está viendo en la pantalla de resumen
let entrenamientoEnResumen = null;

// Rellena la pantalla de resumen. Se usa al terminar un entrenamiento
// (recienTerminado = true) y al abrirlo desde el historial (false).
function pintarResumen(entrenamiento, recienTerminado) {
  entrenamientoEnResumen = entrenamiento;

  const fin = new Date(entrenamiento.fecha);
  const partes = [fechaLegibleTitulo(fin) + ", " + fin.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })];
  if (tieneDuracion(entrenamiento)) {
    partes.push(textoDuracion(entrenamiento.duracion));
  }
  partes.push(textoSeries(entrenamiento));

  document.getElementById("resumen-titulo").textContent = recienTerminado ? "¡Entrenamiento guardado!" : "Entrenamiento";
  document.getElementById("boton-resumen-listo").textContent = recienTerminado ? "Volver al inicio" : "Volver al historial";
  document.getElementById("error-resumen").hidden = true;
  document.getElementById("resumen-rutina").textContent = entrenamiento.rutina.nombre;
  document.getElementById("resumen-datos").textContent = partes.join(" · ");

  const contenedor = document.getElementById("resumen-ejercicios");
  contenedor.innerHTML = "";
  entrenamiento.ejercicios.forEach(function (ejercicio) {
    const bloque = document.createElement("div");
    bloque.className = "bloque-ejercicio";

    const titulo = document.createElement("h3");
    titulo.className = "bloque-titulo";
    titulo.appendChild(crearEnlaceEjercicio(ejercicio.id, ejercicio.nombre));
    bloque.appendChild(titulo);

    const lista = document.createElement("ol");
    lista.className = "series-resumen";
    ejercicio.series.forEach(function (serie) {
      const elemento = document.createElement("li");
      elemento.textContent = textoSerie(serie, ejercicio.medicion);
      lista.appendChild(elemento);
    });
    bloque.appendChild(lista);

    if (ejercicio.nota) {
      const nota = document.createElement("p");
      nota.className = "nota-ejercicio";
      nota.textContent = ejercicio.nota;
      bloque.appendChild(nota);
    }

    contenedor.appendChild(bloque);
  });
}

document.getElementById("boton-resumen-listo").addEventListener("click", volver);

// "Borrar entrenamiento" pregunta antes de eliminarlo
document.getElementById("boton-borrar-entreno").addEventListener("click", function () {
  const fecha = fechaLegible(new Date(entrenamientoEnResumen.fecha));
  const seguro = confirm("¿Seguro que quieres borrar el entrenamiento del " + fecha + "? No se puede deshacer.");
  if (!seguro) {
    return;
  }

  const entrenamientos = leerLista(CLAVE_ENTRENAMIENTOS).filter(function (guardado) {
    return guardado.id !== entrenamientoEnResumen.id;
  });

  if (!guardarDatos(CLAVE_ENTRENAMIENTOS, entrenamientos)) {
    mostrarError(document.getElementById("error-resumen"), "No se ha podido borrar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  mostrarAvisoBreve("Entrenamiento borrado");
  volver(); // De vuelta al historial (o al inicio, si se acababa de terminar)
});


// ============================================================
// PROGRESO DE UN EJERCICIO
// Dirección: #ejercicio-<id>. No guarda nada: todo se calcula cada vez
// con los entrenamientos guardados, buscando el ejercicio por su id (el
// nombre puede cambiar). Solo cuentan las series con todos sus datos.
// Qué serie es mejor depende de cómo se mide el ejercicio: más peso (y,
// con el mismo peso, más repeticiones), más repeticiones o más segundos.
// ============================================================

// Los textos de la pantalla, según cómo se mide el ejercicio
const TEXTOS_PROGRESO = {
  "peso": { titulo: "Mejor peso de cada entrenamiento (kg)", descripcion: "Mejor peso" },
  "peso-corporal": { titulo: "Mejor serie de cada entrenamiento (reps)", descripcion: "Mejor serie" },
  "tiempo": { titulo: "Mejor serie de cada entrenamiento (segundos)", descripcion: "Mejor serie" }
};

const NUMERO_ULTIMOS = 10; // Cuántos entrenamientos salen en la lista de abajo

// El nombre de un ejercicio, como botón que abre su progreso
function crearEnlaceEjercicio(id, nombre) {
  const boton = document.createElement("button");
  boton.className = "enlace-ejercicio";
  const texto = document.createElement("span");
  texto.className = "ejercicio-nombre";
  texto.textContent = nombre;
  const flecha = crearFlecha();
  flecha.setAttribute("aria-hidden", "true");
  boton.appendChild(texto);
  boton.appendChild(flecha);
  boton.addEventListener("click", function () {
    irA("ejercicio-" + id);
  });
  return boton;
}

// Si una serie (ya con números) tiene todos los datos de su tipo, mayores
// que 0. En los ejercicios con peso, 0 kg es "sin peso" y no cuenta.
function esSerieCompleta(serie, medicion) {
  return camposDe(medicion).every(function (campo) {
    return serie[campo.nombre] > 0;
  });
}

// El dato principal de una serie, el de la gráfica: kg, repeticiones o segundos
function valorPrincipal(serie, medicion) {
  return serie[camposDe(medicion)[0].nombre];
}

// Ese dato, en texto: "62,5 kg", "15 reps", "45 s"
function textoValor(valor, medicion) {
  if (medicion === "peso-corporal") {
    return valor + (valor === 1 ? " rep" : " reps");
  }
  return formatoNumero(valor) + (medicion === "tiempo" ? " s" : " kg");
}

// Los entrenamientos guardados con un ejercicio, del más antiguo al más
// reciente: [{ fecha: Date, series: [{ kg, reps }, ...] }, ...] (o series
// con reps, o con segundos, según "medicion").
// (Los guardados solo tienen series hechas.) Si el ejercicio estaba dos
// veces en un entrenamiento, se juntan sus series.
function sesionesDe(idEjercicio, medicion) {
  const sesiones = [];
  leerLista(CLAVE_ENTRENAMIENTOS).forEach(function (entrenamiento) {
    const series = [];
    entrenamiento.ejercicios.forEach(function (ejercicio) {
      if (ejercicio.id === idEjercicio && ejercicio.medicion === medicion) {
        series.push(...ejercicio.series.filter(function (serie) {
          return esSerieCompleta(serie, medicion);
        }));
      }
    });
    if (series.length > 0) {
      sesiones.push({ fecha: new Date(entrenamiento.fecha), series: series });
    }
  });
  return sesiones.sort(function (a, b) {
    return a.fecha - b.fecha;
  });
}

// Si una serie es mejor que otra. Se comparan sus datos en orden: con
// peso, primero los kg y, si son iguales, las repeticiones; en los demás
// solo hay un dato (repeticiones o segundos).
function esMejorSerie(serie, otra, medicion) {
  for (const campo of camposDe(medicion)) {
    if (serie[campo.nombre] !== otra[campo.nombre]) {
      return serie[campo.nombre] > otra[campo.nombre];
    }
  }
  return false;
}

// La mejor serie de una lista (la primera, si hay empate). null si está vacía.
function mejorSerie(series, medicion) {
  return series.reduce(function (mejor, serie) {
    return !mejor || esMejorSerie(serie, mejor, medicion) ? serie : mejor;
  }, null);
}

// La mejor serie de un ejercicio en los entrenamientos guardados, o null
function mejorSerieGuardada(idEjercicio, medicion) {
  return mejorSerie(sesionesDe(idEjercicio, medicion).flatMap(function (sesion) {
    return sesion.series;
  }), medicion);
}

// Peso máximo que se podría levantar una sola vez, según la fórmula de Epley
function maximoEstimado(serie) {
  return serie.kg * (1 + serie.reps / 30);
}

// Peso con un decimal como mucho: 53.33 → "53,3"
function textoUnDecimal(numero) {
  return formatoNumero(Math.round(numero * 10) / 10);
}

// Fecha corta: "20 oct"
function fechaCorta(fecha) {
  return fecha.getDate() + " " + fecha.toLocaleDateString("es-ES", { month: "short" }).replace(".", "");
}

// Un ejercicio por su id, con su nombre y su medición. Si ya no está en la
// lista de ejercicios, como estaba en el último entrenamiento guardado.
// null si no aparece en ningún sitio.
function ejercicioParaProgreso(id) {
  const ejercicio = buscarEjercicio(id);
  if (ejercicio) {
    return ejercicio;
  }
  let encontrado = null;
  leerLista(CLAVE_ENTRENAMIENTOS).forEach(function (entrenamiento) {
    entrenamiento.ejercicios.forEach(function (hecho) {
      if (hecho.id === id) {
        encontrado = hecho;
      }
    });
  });
  return encontrado;
}

// Rellena la pantalla de progreso de un ejercicio
function pintarProgresoEjercicio(ejercicio) {
  const medicion = ejercicio.medicion;
  document.getElementById("ejercicio-nombre").textContent = ejercicio.nombre;

  const sesiones = sesionesDe(ejercicio.id, medicion);
  const hayDatos = sesiones.length > 0;
  const hayGrafica = sesiones.length >= 2;
  document.getElementById("datos-ejercicio").hidden = !hayDatos;
  document.getElementById("zona-ultimos").hidden = !hayDatos;
  document.getElementById("zona-grafica").hidden = !hayGrafica;
  document.getElementById("mensaje-progreso").hidden = hayGrafica;

  if (hayDatos) {
    pintarDatosEjercicio(sesiones, medicion);
    pintarUltimos(sesiones, medicion);
  }
  if (hayGrafica) {
    pintarGrafica(sesiones, medicion);
  } else {
    document.getElementById("mensaje-progreso").textContent = hayDatos
      ? "Entrena una vez más para ver tu progreso"
      : "Entrena este ejercicio dos veces para ver tu progreso";
  }
}

// Los datos de arriba. El máximo estimado solo tiene sentido con peso.
function pintarDatosEjercicio(sesiones, medicion) {
  const series = sesiones.flatMap(function (sesion) { return sesion.series; });
  const mejor = mejorSerie(series, medicion); // La misma regla que la marca "Récord"
  const ultima = sesiones[sesiones.length - 1].fecha;
  const esDeEsteAnio = ultima.getFullYear() === new Date().getFullYear();

  const conPeso = medicion === "peso";
  document.getElementById("mejor-serie-valor").textContent = textoValor(valorPrincipal(mejor, medicion), medicion);
  document.getElementById("mejor-serie-detalle").textContent =
    conPeso ? "× " + textoValor(mejor.reps, "peso-corporal") : "en una serie";
  document.getElementById("dato-maximo").hidden = !conPeso;
  if (conPeso) {
    document.getElementById("maximo-estimado").textContent = textoUnDecimal(Math.max(...series.map(maximoEstimado))) + " kg";
  }
  document.getElementById("ultima-vez-dia").textContent = fechaCorta(ultima);
  document.getElementById("ultima-vez-detalle").textContent =
    esDeEsteAnio ? ultima.toLocaleDateString("es-ES", { weekday: "long" }) : ultima.getFullYear();
}

// La lista de abajo: fecha y series, del más reciente al más antiguo
function pintarUltimos(sesiones, medicion) {
  const lista = document.getElementById("ultimos-ejercicio");
  lista.innerHTML = "";
  sesiones.slice(-NUMERO_ULTIMOS).reverse().forEach(function (sesion) {
    const elemento = document.createElement("li");
    const fecha = document.createElement("p");
    fecha.className = "ultimos-fecha";
    fecha.textContent = fechaLegibleTitulo(sesion.fecha);
    const series = document.createElement("p");
    series.className = "ultimos-series";
    sesion.series.forEach(function (serie) {
      const texto = document.createElement("span");
      texto.textContent = textoValor(valorPrincipal(serie, medicion), medicion) + (medicion === "peso" ? " × " + serie.reps : "");
      series.appendChild(texto);
    });
    elemento.appendChild(fecha);
    elemento.appendChild(series);
    lista.appendChild(elemento);
  });
}

// ---------- Las gráficas (progreso de un ejercicio y peso corporal) ----------
// Un dibujo SVG (hecho con líneas y círculos, sin librerías). Aquí se
// calcula dónde va cada cosa; los colores y grosores están en estilos.css.
// Las medidas son las del dibujo, que después se adapta al ancho del móvil.
const GRAFICA = { ancho: 320, alto: 200, izquierda: 42, derecha: 306, arriba: 26, abajo: 166 };
const ANCHO_VALOR = 52;   // Lo que ocupa, más o menos, un texto como "182,5 kg"
const MAXIMO_PUNTOS = 20; // Con más entrenamientos, solo se dibuja el último punto, para que no se amontonen

// Crea una pieza del dibujo: crearSvg("circle", "grafica-punto", { cx: 10, cy: 20, r: 4 })
function crearSvg(tipo, clase, atributos, texto) {
  const pieza = document.createElementNS("http://www.w3.org/2000/svg", tipo);
  pieza.setAttribute("class", clase);
  Object.keys(atributos).forEach(function (nombre) {
    pieza.setAttribute(nombre, atributos[nombre]);
  });
  if (texto) {
    pieza.textContent = texto;
  }
  return pieza;
}

// Los números que se marcan a la izquierda, redondos y con 4 tramos como
// mucho: de 41 a 58 kg → [40, 45, 50, 55, 60]. Con soloEnteros no hay
// decimales (para repeticiones y segundos).
function marcasDelEje(minimo, maximo, soloEnteros) {
  if (minimo === maximo) {
    // Siempre el mismo valor: se deja sitio por encima y por debajo
    const margen = maximo >= 10 ? 5 : 1;
    minimo = Math.max(0, minimo - margen);
    maximo = maximo + margen;
  }
  let salto = 0;
  for (let escala = 0.1; !salto; escala *= 10) {
    salto = [1, 2, 2.5, 5].map(function (numero) {
      return numero * escala;
    }).find(function (posible) {
      return (!soloEnteros || Number.isInteger(posible)) && Math.ceil(maximo / posible) - Math.floor(minimo / posible) <= 4;
    });
  }
  const marcas = [];
  for (let i = Math.floor(minimo / salto); i <= Math.ceil(maximo / salto); i++) {
    marcas.push(Math.round(i * salto * 100) / 100); // Sin restos como 0,30000000000000004
  }
  return marcas;
}

// La fecha en el eje de abajo: con el año solo si la gráfica abarca varios
function fechaDelEje(fecha, primera, ultima) {
  const hayVariosAnios = primera.getFullYear() !== ultima.getFullYear();
  return fechaCorta(fecha) + (hayVariosAnios ? " " + fecha.getFullYear() : "");
}

// La base de una gráfica: las líneas de fondo con sus números y las dos
// fechas. Devuelve el dibujo (svg) y cómo pasar de fecha y valor (kg,
// repeticiones o segundos) a posición, para añadir encima los puntos y las líneas.
function crearBaseGrafica(valores, primeraFecha, ultimaFecha, descripcion, soloEnteros) {
  const marcas = marcasDelEje(Math.min(...valores), Math.max(...valores), soloEnteros);
  const valorAbajo = marcas[0];
  const valorArriba = marcas[marcas.length - 1];
  const tiempoTotal = ultimaFecha - primeraFecha;

  // De fecha y valor a posición en el dibujo. La distancia entre puntos
  // depende de los días que pasaron entre uno y otro.
  function posicionX(fecha) {
    const parte = tiempoTotal > 0 ? (fecha - primeraFecha) / tiempoTotal : 0.5;
    return GRAFICA.izquierda + 6 + parte * (GRAFICA.derecha - GRAFICA.izquierda - 6);
  }
  function posicionY(valor) {
    return GRAFICA.abajo - (valor - valorAbajo) / (valorArriba - valorAbajo) * (GRAFICA.abajo - GRAFICA.arriba);
  }

  const svg = crearSvg("svg", "grafica-dibujo", {
    viewBox: "0 0 " + GRAFICA.ancho + " " + GRAFICA.alto,
    role: "img",
    "aria-label": descripcion
  });

  // Líneas horizontales con su número a la izquierda
  marcas.forEach(function (marca) {
    const y = posicionY(marca);
    svg.appendChild(crearSvg("line", "grafica-guia", { x1: GRAFICA.izquierda, x2: GRAFICA.derecha, y1: y, y2: y }));
    svg.appendChild(crearSvg("text", "grafica-texto", { x: GRAFICA.izquierda - 8, y: y + 4, "text-anchor": "end" }, formatoNumero(marca)));
  });

  // La primera y la última fecha
  svg.appendChild(crearSvg("text", "grafica-texto", { x: GRAFICA.izquierda, y: GRAFICA.alto - 6 }, fechaDelEje(primeraFecha, primeraFecha, ultimaFecha)));
  svg.appendChild(crearSvg("text", "grafica-texto", { x: GRAFICA.derecha, y: GRAFICA.alto - 6, "text-anchor": "end" }, fechaDelEje(ultimaFecha, primeraFecha, ultimaFecha)));

  return { svg: svg, posicionX: posicionX, posicionY: posicionY };
}

// La gráfica del progreso de un ejercicio: el mejor peso (o las repeticiones
// o los segundos de la mejor serie) de cada entrenamiento
function pintarGrafica(sesiones, medicion) {
  const textos = TEXTOS_PROGRESO[medicion];
  document.getElementById("titulo-grafica").textContent = textos.titulo;
  const datos = sesiones.map(function (sesion) {
    return { fecha: sesion.fecha, valor: valorPrincipal(mejorSerie(sesion.series, medicion), medicion) };
  });
  const primero = datos[0];
  const ultimo = datos[datos.length - 1];
  const descripcion = textos.descripcion + " de cada entrenamiento, en " + datos.length + " entrenamientos: de " +
    textoValor(primero.valor, medicion) + " (" + fechaDelEje(primero.fecha, primero.fecha, ultimo.fecha) + ") a " +
    textoValor(ultimo.valor, medicion) + " (" + fechaDelEje(ultimo.fecha, primero.fecha, ultimo.fecha) + ")";
  const { svg, posicionX, posicionY } = crearBaseGrafica(
    datos.map(function (dato) { return dato.valor; }), primero.fecha, ultimo.fecha, descripcion, medicion !== "peso");

  // La línea y los puntos
  svg.appendChild(crearSvg("polyline", "grafica-linea", {
    points: datos.map(function (dato) { return posicionX(dato.fecha) + "," + posicionY(dato.valor); }).join(" ")
  }));
  (datos.length > MAXIMO_PUNTOS ? [ultimo] : datos).forEach(function (dato) {
    svg.appendChild(crearSvg("circle", "grafica-punto", { cx: posicionX(dato.fecha), cy: posicionY(dato.valor), r: 4 }));
  });

  // El valor del último punto, escrito por encima de la línea: se mira lo
  // más alto que llega la línea en el ancho que ocupa el texto
  const inicioTexto = GRAFICA.derecha - ANCHO_VALOR;
  let altoLinea = posicionY(ultimo.valor);
  for (let i = datos.length - 2; i >= 0; i--) {
    const x = posicionX(datos[i].fecha);
    const y = posicionY(datos[i].valor);
    if (x < inicioTexto) {
      // Este punto queda fuera: cuenta la altura de la línea donde empieza el texto
      const siguienteX = posicionX(datos[i + 1].fecha);
      const siguienteY = posicionY(datos[i + 1].valor);
      altoLinea = Math.min(altoLinea, y + (siguienteY - y) * (inicioTexto - x) / (siguienteX - x));
      break;
    }
    altoLinea = Math.min(altoLinea, y);
  }
  svg.appendChild(crearSvg("text", "grafica-valor", {
    x: GRAFICA.derecha + 6,
    y: altoLinea - 11,
    "text-anchor": "end"
  }, textoValor(ultimo.valor, medicion)));

  document.getElementById("grafica-ejercicio").replaceChildren(svg);
}


// ============================================================
// PROGRESO: CALENDARIO MENSUAL
// La dirección dice qué mes se ve y, si se ha elegido uno, qué día:
//   #progreso             → el mes actual
//   #progreso-2026-09     → septiembre de 2026
//   #progreso-2026-09-14  → ese mes, con la lista de entrenamientos del día 14
// Así "atrás" vuelve al mismo mes, y las flechas no llenan el historial
// del navegador (sustituyen la dirección en vez de añadir una).
// Todas las fechas se miran con la hora local del dispositivo.
// ============================================================

// El mes que se está viendo (mes: de 0 = enero a 11 = diciembre)
let mesEnProgreso = { anio: 0, mes: 0 };

function dosCifras(numero) {
  return numero < 10 ? "0" + numero : String(numero);
}

// "2026-10-20": el día de una fecha según la hora local del dispositivo.
// (Si se usara la hora universal, un entrenamiento a las 00:30 podría
// salir en el día anterior.)
function claveDia(fecha) {
  return fecha.getFullYear() + "-" + dosCifras(fecha.getMonth() + 1) + "-" + dosCifras(fecha.getDate());
}

// Los entrenamientos guardados agrupados por día: { "2026-10-20": [ ... ], ... }
function entrenamientosPorDia() {
  const porDia = {};
  leerLista(CLAVE_ENTRENAMIENTOS)
    .slice()
    .sort(function (a, b) {
      return a.fecha.localeCompare(b.fecha);
    })
    .forEach(function (entrenamiento) {
      const clave = claveDia(new Date(entrenamiento.fecha));
      if (!porDia[clave]) {
        porDia[clave] = [];
      }
      porDia[clave].push(entrenamiento);
    });
  return porDia;
}

// Dibuja el calendario de un mes. diaElegido es una clave como "2026-10-20"
// (o null): si ese día tiene entrenamientos, se muestra su lista debajo.
function pintarProgreso(anio, mes, diaElegido) {
  mesEnProgreso = { anio: anio, mes: mes };

  const hoy = new Date();
  const claveHoy = claveDia(hoy);
  const porDia = entrenamientosPorDia();
  const nombreMes = new Date(anio, mes, 1).toLocaleDateString("es-ES", { month: "long" });

  document.getElementById("calendario-mes").textContent =
    nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1) + " " + anio;

  const dias = document.getElementById("calendario-dias");
  dias.innerHTML = "";

  // Huecos antes del día 1, para que caiga en su día de la semana.
  // getDay() da 0 = domingo; se pasa a 0 = lunes, porque la semana empieza en lunes.
  const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7;
  for (let i = 0; i < huecos; i++) {
    dias.appendChild(document.createElement("span"));
  }

  const diasDelMes = new Date(anio, mes + 1, 0).getDate(); // El "día 0" del mes siguiente es el último de este
  let totalMes = 0;

  for (let dia = 1; dia <= diasDelMes; dia++) {
    const clave = anio + "-" + dosCifras(mes + 1) + "-" + dosCifras(dia);
    const delDia = porDia[clave] || [];
    totalMes += delDia.length;

    // Los días con entrenamiento son botones; los demás, solo un número
    const celda = document.createElement(delDia.length > 0 ? "button" : "span");
    celda.className = "dia";
    celda.textContent = dia;
    celda.classList.toggle("dia-hoy", clave === claveHoy);

    if (delDia.length > 0) {
      celda.classList.add("dia-con-entreno");
      celda.classList.toggle("dia-elegido", clave === diaElegido);
      celda.setAttribute("aria-label", dia + " de " + nombreMes + ": " +
        (delDia.length === 1 ? "1 entrenamiento" : delDia.length + " entrenamientos"));
      celda.addEventListener("click", function () {
        if (delDia.length === 1) {
          irA("historial-" + delDia[0].id);
        } else {
          history.replaceState(history.state, "", "#progreso-" + clave);
          mostrarPantallaActual();
        }
      });
    }

    dias.appendChild(celda);
  }

  // "Este mes: 8 entrenamientos" o "En septiembre: 3 entrenamientos"
  let cuando = "Este mes";
  if (anio !== hoy.getFullYear() || mes !== hoy.getMonth()) {
    cuando = "En " + nombreMes + (anio !== hoy.getFullYear() ? " de " + anio : "");
  }
  document.getElementById("calendario-total").textContent =
    cuando + ": " + (totalMes === 1 ? "1 entrenamiento" : totalMes + " entrenamientos");

  pintarDiaElegido(diaElegido, porDia[diaElegido] || []);
}

// Lista para elegir cuando un día tiene más de un entrenamiento
function pintarDiaElegido(clave, delDia) {
  const panel = document.getElementById("dia-elegido");
  panel.hidden = delDia.length === 0;
  if (delDia.length === 0) {
    return;
  }

  const partes = clave.split("-").map(Number);
  document.getElementById("dia-elegido-titulo").textContent =
    fechaLegibleTitulo(new Date(partes[0], partes[1] - 1, partes[2]));

  const lista = document.getElementById("dia-elegido-lista");
  lista.innerHTML = "";
  delDia.forEach(function (entrenamiento) {
    const hora = new Date(entrenamiento.fecha).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    const subtitulo = hora + " · " + textoCantidad(entrenamiento) + " · " + textoSeries(entrenamiento);
    const tarjeta = crearTarjeta(entrenamiento.rutina.nombre, subtitulo, crearFlecha());
    tarjeta.addEventListener("click", function () {
      irA("historial-" + entrenamiento.id);
    });
    lista.appendChild(tarjeta);
  });

  panel.scrollIntoView({ block: "nearest" });
}

// Al entrar en "Progreso": el mes actual
function abrirProgreso() {
  const hoy = new Date();
  pintarProgreso(hoy.getFullYear(), hoy.getMonth(), null);
}

// Cambia de mes con las flechas (-1 = anterior, +1 = siguiente)
function cambiarMes(cuanto) {
  // new Date se encarga de pasar de diciembre a enero (y al revés)
  const fecha = new Date(mesEnProgreso.anio, mesEnProgreso.mes + cuanto, 1);
  history.replaceState(history.state, "", "#progreso-" + fecha.getFullYear() + "-" + dosCifras(fecha.getMonth() + 1));
  mostrarPantallaActual();
}

document.getElementById("mes-anterior").addEventListener("click", function () {
  cambiarMes(-1);
});

document.getElementById("mes-siguiente").addEventListener("click", function () {
  cambiarMes(1);
});


// ============================================================
// PESO CORPORAL
// Una lista aparte con un registro por día: { fecha: "2026-10-20", kg: 72.5 }.
// La fecha es el día según la hora local del móvil (claveDia), sin hora:
// así no cambia aunque se viaje a otro país. Como hay uno por día, la
// fecha sirve para identificar cada registro.
// La app solo muestra números: nada de consejos ni valoraciones.
// ============================================================
const PESO_MINIMO = 20;
const PESO_MAXIMO = 300;
const PRIMERA_FECHA_PESO = "2000-01-01"; // Para avisar si se escribe mal el año

const formularioPeso = document.getElementById("formulario-peso");
const campoPeso = document.getElementById("campo-peso");
const campoFechaPeso = document.getElementById("campo-fecha-peso");
const errorPeso = document.getElementById("error-peso");

let pesoEnEdicion = null;    // La fecha del registro que se edita, o null
let hoyEnFormulario = null;  // El "hoy" con el que se preparó el formulario

// ---------- Días ----------
// Los días se escriben "2026-10-20": así se pueden comparar y ordenar como texto

function claveHoy() {
  return claveDia(new Date());
}

// "2026-10-20" → fecha, a mediodía (para que el cambio de hora no la mueva de día)
function fechaDeClave(clave) {
  const partes = clave.split("-").map(Number);
  return new Date(partes[0], partes[1] - 1, partes[2], 12);
}

function restarDias(clave, dias) {
  const fecha = fechaDeClave(clave);
  fecha.setDate(fecha.getDate() - dias);
  return claveDia(fecha);
}

// Si es un día que existe de verdad, bien escrito ("2026-02-30" no lo es)
function esClaveDia(valor) {
  return typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor) && claveDia(fechaDeClave(valor)) === valor;
}

// ---------- Datos ----------

// Los registros, del más reciente al más antiguo
function leerPesos() {
  return leerLista(CLAVE_PESOS).slice().sort(function (a, b) {
    return b.fecha.localeCompare(a.fecha);
  });
}

function buscarPeso(fecha) {
  return leerLista(CLAVE_PESOS).find(function (registro) {
    return registro.fecha === fecha;
  });
}

// Guarda un registro y quita el que hubiera ese día, para que nunca haya
// dos. Si se está editando uno y se le cambia la fecha, quita también el
// de la fecha antigua (fechaAnterior). Devuelve false si no se puede guardar.
function guardarRegistroPeso(registro, fechaAnterior) {
  const otros = leerLista(CLAVE_PESOS).filter(function (guardado) {
    return guardado.fecha !== registro.fecha && guardado.fecha !== fechaAnterior;
  });
  otros.push(registro);
  return guardarDatos(CLAVE_PESOS, otros);
}

// Media de los registros entre dos días (los dos incluidos). null si no hay ninguno.
function mediaEntre(pesos, desde, hasta) {
  const elegidos = pesos.filter(function (registro) {
    return registro.fecha >= desde && registro.fecha <= hasta;
  });
  if (elegidos.length === 0) {
    return null;
  }
  return elegidos.reduce(function (suma, registro) {
    return suma + registro.kg;
  }, 0) / elegidos.length;
}

// Media de los 7 días que acaban en "dia" (ese día y los 6 anteriores)
function mediaSemanal(pesos, dia) {
  return mediaEntre(pesos, restarDias(dia, 6), dia);
}

// ---------- Pantalla ----------

function abrirPeso() {
  prepararFormularioPeso();
  pintarPeso();
}

// Deja el formulario listo para un registro nuevo, con la fecha de hoy
function prepararFormularioPeso() {
  pesoEnEdicion = null;
  hoyEnFormulario = claveHoy();
  campoPeso.value = "";
  campoFechaPeso.max = hoyEnFormulario;
  campoFechaPeso.value = hoyEnFormulario;
  errorPeso.hidden = true;
  actualizarFormularioPeso();
}

// Si ya hay un registro en la fecha elegida, lo dice y el botón pasa a "Actualizar"
function actualizarFormularioPeso() {
  const existente = buscarPeso(campoFechaPeso.value);
  const editando = pesoEnEdicion !== null;
  const aviso = document.getElementById("peso-existente");
  aviso.hidden = !existente || existente.fecha === pesoEnEdicion;
  if (existente) {
    aviso.textContent = "Ya hay un registro de ese día: " + formatoNumero(existente.kg) + " kg";
  }
  const textoEditando = document.getElementById("peso-editando");
  textoEditando.hidden = !editando;
  if (editando) {
    textoEditando.textContent = "Editando el registro del " + fechaLegible(fechaDeClave(pesoEnEdicion));
  }
  document.getElementById("boton-guardar-peso").textContent = existente || editando ? "Actualizar" : "Guardar";
  document.getElementById("boton-cancelar-peso").hidden = !editando;
}

// Los datos y la lista (el formulario no se toca)
function pintarPeso() {
  const pesos = leerPesos();
  pintarDatosPeso(pesos);
  pintarZonaGraficaPeso(pesos);
  pintarListaPesos(pesos);
}

function pintarDatosPeso(pesos) {
  const hoy = claveHoy();
  const media = mediaSemanal(pesos, hoy);
  const mediaAnterior = mediaSemanal(pesos, restarDias(hoy, 7));
  const ultimo = pesos[0];

  document.getElementById("peso-ultimo").textContent = ultimo ? formatoNumero(ultimo.kg) + " kg" : "—";
  document.getElementById("peso-ultimo-fecha").textContent = ultimo ? fechaCortaConAnio(fechaDeClave(ultimo.fecha)) : "";
  document.getElementById("peso-media").textContent = media === null ? "—" : textoUnDecimal(media) + " kg";
  document.getElementById("peso-diferencia").textContent =
    media === null || mediaAnterior === null ? "—" : textoConSigno(media - mediaAnterior) + " kg";
}

// Con un decimal y su signo: "+0,4", "-0,3", "0"
function textoConSigno(numero) {
  const texto = textoUnDecimal(Math.abs(numero));
  if (texto === "0") {
    return "0";
  }
  return (numero > 0 ? "+" : "-") + texto;
}

// "20 oct" o, si no es de este año, "20 oct 2025"
function fechaCortaConAnio(fecha) {
  const esDeEsteAnio = fecha.getFullYear() === new Date().getFullYear();
  return fechaCorta(fecha) + (esDeEsteAnio ? "" : " " + fecha.getFullYear());
}

function pintarListaPesos(pesos) {
  document.getElementById("zona-registros-peso").hidden = pesos.length === 0;
  const lista = document.getElementById("lista-pesos");
  lista.innerHTML = "";
  pesos.forEach(function (registro) {
    const fecha = fechaDeClave(registro.fecha);
    const elemento = document.createElement("li");
    elemento.className = "registro-peso";

    const textos = document.createElement("div");
    textos.className = "registro-textos";
    const kg = document.createElement("p");
    kg.className = "ultimos-fecha";
    kg.textContent = formatoNumero(registro.kg) + " kg";
    const dia = document.createElement("p");
    dia.className = "registro-dia";
    dia.textContent = fecha.toLocaleDateString("es-ES", { weekday: "long" }) + " " + fechaCortaConAnio(fecha);
    textos.appendChild(kg);
    textos.appendChild(dia);

    elemento.appendChild(textos);
    elemento.appendChild(crearBotonPequeno("boton-nota", "Editar", "Editar el registro del " + fechaLegible(fecha), function () {
      editarPeso(registro);
    }));
    elemento.appendChild(crearBotonPequeno("boton-quitar", "Borrar", "Borrar el registro del " + fechaLegible(fecha), function () {
      borrarPeso(registro);
    }));
    lista.appendChild(elemento);
  });
}

// ---------- Gráfica ----------
// Cada registro es un punto. La línea es la media semanal: para cada
// registro, la media de ese día y los 6 anteriores.

const DIAS_PERIODO = { "mes": 30, "tres-meses": 90, "todo": null }; // null = sin límite
let periodoPeso = "mes";

function pintarZonaGraficaPeso(pesos) {
  const haySuficientes = pesos.length >= 2;
  document.getElementById("zona-grafica-peso").hidden = !haySuficientes;
  document.getElementById("mensaje-peso").hidden = haySuficientes;
  if (!haySuficientes) {
    return;
  }

  document.querySelectorAll("#periodos-peso .filtro").forEach(function (boton) {
    boton.setAttribute("aria-pressed", String(boton.dataset.periodo === periodoPeso));
  });

  const dias = DIAS_PERIODO[periodoPeso];
  const desde = dias === null ? "" : restarDias(claveHoy(), dias - 1);
  const elegidos = pesos.filter(function (registro) {
    return registro.fecha >= desde;
  }).reverse(); // Del más antiguo al más reciente

  const hayGrafica = elegidos.length >= 2;
  document.getElementById("grafica-peso").hidden = !hayGrafica;
  document.getElementById("leyenda-peso").hidden = !hayGrafica;
  document.getElementById("periodo-sin-datos").hidden = hayGrafica;
  if (hayGrafica) {
    pintarGraficaPeso(elegidos.map(function (registro) {
      // La media se calcula con todos los registros, también los de antes del periodo
      return { fecha: fechaDeClave(registro.fecha), kg: registro.kg, media: mediaSemanal(pesos, registro.fecha) };
    }));
  }
}

function pintarGraficaPeso(datos) {
  const primero = datos[0];
  const ultimo = datos[datos.length - 1];
  const numeros = datos.flatMap(function (dato) { return [dato.kg, dato.media]; });
  const descripcion = "Peso de " + datos.length + " días, del " + fechaLegible(primero.fecha) + " (" + formatoNumero(primero.kg) +
    " kg) al " + fechaLegible(ultimo.fecha) + " (" + formatoNumero(ultimo.kg) + " kg), con la media semanal";
  const { svg, posicionX, posicionY } = crearBaseGrafica(numeros, primero.fecha, ultimo.fecha, descripcion);

  datos.forEach(function (dato) {
    svg.appendChild(crearSvg("circle", "grafica-dia", { cx: posicionX(dato.fecha), cy: posicionY(dato.kg), r: 3 }));
  });
  svg.appendChild(crearSvg("polyline", "grafica-linea", {
    points: datos.map(function (dato) { return posicionX(dato.fecha) + "," + posicionY(dato.media); }).join(" ")
  }));

  document.getElementById("grafica-peso").replaceChildren(svg);
}

document.querySelectorAll("#periodos-peso .filtro").forEach(function (boton) {
  boton.addEventListener("click", function () {
    periodoPeso = boton.dataset.periodo;
    pintarZonaGraficaPeso(leerPesos());
  });
});

// ---------- Guardar, editar y borrar ----------

// "Editar": lleva el registro al formulario de arriba
function editarPeso(registro) {
  pesoEnEdicion = registro.fecha;
  campoPeso.value = formatoNumero(registro.kg);
  campoFechaPeso.value = registro.fecha;
  errorPeso.hidden = true;
  actualizarFormularioPeso();
  window.scrollTo(0, 0);
}

function borrarPeso(registro) {
  if (!confirm("¿Seguro que quieres borrar el registro del " + fechaLegible(fechaDeClave(registro.fecha)) +
      " (" + formatoNumero(registro.kg) + " kg)? No se puede deshacer.")) {
    return;
  }
  const quedan = leerLista(CLAVE_PESOS).filter(function (guardado) {
    return guardado.fecha !== registro.fecha;
  });
  if (!guardarDatos(CLAVE_PESOS, quedan)) {
    mostrarAvisoBreve("No se ha podido borrar");
    return;
  }
  if (pesoEnEdicion === registro.fecha) {
    prepararFormularioPeso(); // Se estaba editando justo ese
  } else {
    actualizarFormularioPeso();
  }
  pintarPeso();
  mostrarAvisoBreve("Registro borrado");
}

formularioPeso.addEventListener("submit", function (evento) {
  evento.preventDefault(); // Que el formulario no recargue la página

  const kg = leerNumero(campoPeso.value, true);
  if (kg === null || kg < PESO_MINIMO || kg > PESO_MAXIMO) {
    mostrarError(errorPeso, "Escribe un peso entre " + PESO_MINIMO + " y " + PESO_MAXIMO + " kg, solo con números (por ejemplo, 72,5).");
    return;
  }
  const fecha = campoFechaPeso.value;
  if (!esClaveDia(fecha) || fecha < PRIMERA_FECHA_PESO || fecha > claveHoy()) {
    mostrarError(errorPeso, "Elige una fecha válida, que no sea posterior a hoy.");
    return;
  }

  // Al editar se puede cambiar la fecha. Si en la nueva ya había otro registro, se pregunta.
  const existente = buscarPeso(fecha);
  if (existente && pesoEnEdicion !== null && fecha !== pesoEnEdicion &&
      !confirm("Ya hay un registro del " + fechaLegible(fechaDeClave(fecha)) + " (" + formatoNumero(existente.kg) + " kg). ¿Reemplazarlo por este?")) {
    return;
  }

  const seActualiza = Boolean(existente) || pesoEnEdicion !== null;
  if (!guardarRegistroPeso({ fecha: fecha, kg: Math.round(kg * 100) / 100 }, pesoEnEdicion)) {
    mostrarError(errorPeso, "No se ha podido guardar. Puede que tu navegador no permita guardar datos.");
    return;
  }

  document.activeElement.blur(); // Cierra el teclado del móvil
  abrirPeso();
  mostrarAvisoBreve(seActualiza ? "Peso actualizado" : "Peso guardado");
});

document.getElementById("boton-cancelar-peso").addEventListener("click", prepararFormularioPeso);

campoPeso.addEventListener("input", function () {
  errorPeso.hidden = true;
});

campoFechaPeso.addEventListener("change", function () {
  errorPeso.hidden = true;
  actualizarFormularioPeso();
});

// Si la app se quedó abierta en esta pantalla y ya es otro día, "hoy" se
// pone al día: si no, el peso de hoy se guardaría encima del de ayer.
// Si se había elegido otra fecha o se estaba editando, no se cambia.
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible" || pantallaActual().id !== "pantalla-peso" || hoyEnFormulario === claveHoy()) {
    return;
  }
  const teniaHoy = pesoEnEdicion === null && campoFechaPeso.value === hoyEnFormulario;
  hoyEnFormulario = claveHoy();
  campoFechaPeso.max = hoyEnFormulario;
  if (teniaHoy) {
    campoFechaPeso.value = hoyEnFormulario;
    actualizarFormularioPeso();
  }
  pintarPeso();
});


// ============================================================
// SUPLEMENTOS
// La app solo registra lo que escribe cada persona: no recomienda nada,
// ni cantidades, ni dice para qué sirve cada cosa.
// Son dos listas:
//   - suplementos: { id, nombre, cantidad, momento, creado, borrado }.
//     "creado" y "borrado" son días ("2026-10-20"); borrado es null si no
//     se ha borrado. Al borrar uno se apunta el día, en vez de quitarlo:
//     así se sabe cuántos había cada día y los días pasados no cambian.
//   - marcasSuplementos: { fecha: "2026-10-20", tomados: [ids] }, uno por
//     día con alguna marca. Las casillas "se reinician" solas: al
//     empezar un día nuevo, todavía no tiene marcas.
// "Hoy" es siempre el día según la hora local del móvil (claveHoy).
// ============================================================
// "hora" es la que se propone para su recordatorio. No cambiar los "id":
// están en los datos guardados y en los recordatorios del Calendario.
const MOMENTOS = [
  { id: "manana", nombre: "Mañana", hora: "08:00" },
  { id: "tarde", nombre: "Tarde", hora: "16:00" },
  { id: "noche", nombre: "Noche", hora: "22:00" },
  { id: "entrenamiento", nombre: "Con el entrenamiento", hora: "18:00" }
];

let diaEnSuplementos = null; // El "hoy" con el que se dibujó la lista

// ---------- Datos ----------

// Los suplementos que hay ahora (sin los borrados)
function suplementosActuales() {
  return leerLista(CLAVE_SUPLEMENTOS).filter(function (suplemento) {
    return suplemento.borrado === null;
  });
}

function buscarSuplemento(id) {
  return suplementosActuales().find(function (suplemento) {
    return suplemento.id === id;
  });
}

// Los ids de los suplementos marcados un día
function tomadosEl(dia) {
  const marcas = leerLista(CLAVE_MARCAS_SUPLEMENTOS).find(function (guardadas) {
    return guardadas.fecha === dia;
  });
  return marcas ? marcas.tomados : [];
}

// Marca o desmarca un suplemento en un día. Devuelve false si no se puede guardar.
function marcarSuplemento(id, dia, tomado) {
  const tomados = tomadosEl(dia).filter(function (marcado) {
    return marcado !== id;
  });
  if (tomado) {
    tomados.push(id);
  }
  const marcas = leerLista(CLAVE_MARCAS_SUPLEMENTOS).filter(function (guardadas) {
    return guardadas.fecha !== dia;
  });
  if (tomados.length > 0) {
    marcas.push({ fecha: dia, tomados: tomados });
  }
  return guardarDatos(CLAVE_MARCAS_SUPLEMENTOS, marcas);
}

// Guarda un suplemento: reemplaza el que tenga el mismo id o, si es nuevo, lo añade
function guardarSuplemento(suplemento) {
  const lista = leerLista(CLAVE_SUPLEMENTOS);
  const posicion = lista.findIndex(function (guardado) {
    return guardado.id === suplemento.id;
  });
  if (posicion >= 0) {
    lista[posicion] = suplemento;
  } else {
    lista.push(suplemento);
  }
  return guardarDatos(CLAVE_SUPLEMENTOS, lista);
}

// ---------- La lista ----------

function pintarSuplementos() {
  diaEnSuplementos = claveHoy();
  const suplementos = suplementosActuales();
  const tomados = tomadosEl(diaEnSuplementos);

  const contenedor = document.getElementById("lista-suplementos");
  contenedor.innerHTML = "";
  MOMENTOS.forEach(function (momento) {
    const delMomento = suplementos.filter(function (suplemento) {
      return suplemento.momento === momento.id;
    });
    if (delMomento.length === 0) {
      return;
    }
    const titulo = document.createElement("h3");
    titulo.textContent = momento.nombre;
    contenedor.appendChild(titulo);
    const lista = document.createElement("div");
    lista.className = "lista-filas";
    delMomento.forEach(function (suplemento) {
      lista.appendChild(crearFilaSuplemento(suplemento, tomados.includes(suplemento.id)));
    });
    contenedor.appendChild(lista);
  });
  document.getElementById("suplementos-vacio").hidden = suplementos.length > 0;
  document.getElementById("boton-recordatorios").hidden = suplementos.length === 0;
  pintarResumenSuplementos();
}

// Los suplementos que había un día: los de hoy son los de la lista; en un
// día pasado, los que ya se habían añadido y aún no se habían borrado
function suplementosDelDia(dia) {
  if (dia === claveHoy()) {
    return suplementosActuales();
  }
  return leerLista(CLAVE_SUPLEMENTOS).filter(function (suplemento) {
    return suplemento.creado <= dia && (suplemento.borrado === null || suplemento.borrado > dia);
  });
}

// "Hoy: 5 de 6", "Ayer: 6 de 6"... Un día en el que no había ninguno sale con "—"
const DIAS_RESUMEN = 7;
function pintarResumenSuplementos() {
  const hoy = claveHoy();
  const lista = document.getElementById("resumen-suplementos");
  lista.innerHTML = "";
  let hayAlguno = false;

  for (let i = 0; i < DIAS_RESUMEN; i++) {
    const dia = restarDias(hoy, i);
    const tomados = tomadosEl(dia);
    const habia = suplementosDelDia(dia);
    const marcados = habia.filter(function (suplemento) {
      return tomados.includes(suplemento.id);
    });
    hayAlguno = hayAlguno || habia.length > 0;

    const fecha = fechaDeClave(dia);
    const elemento = document.createElement("li");
    elemento.className = "dia-suplementos";
    const nombre = document.createElement("span");
    nombre.className = "dia-suplementos-nombre";
    nombre.textContent = i === 0 ? "Hoy" : i === 1 ? "Ayer" :
      fecha.toLocaleDateString("es-ES", { weekday: "long" }) + " " + fechaCorta(fecha);
    const cuenta = document.createElement("span");
    cuenta.className = "dia-suplementos-cuenta";
    cuenta.textContent = habia.length === 0 ? "—" : marcados.length + " de " + habia.length;
    elemento.appendChild(nombre);
    elemento.appendChild(cuenta);
    lista.appendChild(elemento);
  }

  document.getElementById("zona-resumen-suplementos").hidden = !hayAlguno;
}

// Una fila: nombre y cantidad, "Editar" y la casilla "Tomado hoy"
function crearFilaSuplemento(suplemento, tomado) {
  const fila = document.createElement("div");
  fila.className = "fila-suplemento";
  fila.classList.toggle("suplemento-tomado", tomado);

  const textos = document.createElement("div");
  textos.className = "fila-textos";
  const nombre = document.createElement("span");
  nombre.className = "fila-nombre";
  nombre.textContent = suplemento.nombre;
  textos.appendChild(nombre);
  if (suplemento.cantidad) {
    const cantidadTomada = document.createElement("span");
    cantidadTomada.className = "fila-detalle";
    cantidadTomada.textContent = suplemento.cantidad;
    textos.appendChild(cantidadTomada);
  }
  fila.appendChild(textos);

  fila.appendChild(crearBotonPequeno("boton-nota", "Editar", "Editar " + suplemento.nombre, function () {
    irA("suplemento-editar-" + suplemento.id);
  }));

  const etiqueta = document.createElement("label");
  etiqueta.className = "casilla-tomado";
  const casilla = document.createElement("input");
  casilla.type = "checkbox";
  casilla.checked = tomado;
  casilla.setAttribute("aria-label", suplemento.nombre + ", tomado hoy");
  casilla.addEventListener("change", function () {
    // Si la lista se dibujó ayer (la app se quedó abierta a medianoche),
    // no se marca nada: se enseña la lista de hoy, sin marcas
    if (diaEnSuplementos !== claveHoy()) {
      pintarSuplementos();
      mostrarAvisoBreve("Ha empezado un día nuevo");
      return;
    }
    if (!marcarSuplemento(suplemento.id, diaEnSuplementos, casilla.checked)) {
      casilla.checked = !casilla.checked;
      mostrarAvisoBreve("No se ha podido guardar");
      return;
    }
    fila.classList.toggle("suplemento-tomado", casilla.checked);
    pintarResumenSuplementos();
  });
  const texto = document.createElement("span");
  texto.textContent = "Tomado hoy";
  etiqueta.appendChild(casilla);
  etiqueta.appendChild(texto);
  fila.appendChild(etiqueta);
  return fila;
}

// Al volver a la app otro día, se dibuja la lista del día nuevo
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible" && pantallaActual().id === "pantalla-suplementos" && diaEnSuplementos !== claveHoy()) {
    pintarSuplementos();
  }
});

// ---------- Añadir, editar y borrar ----------
// Añadir y editar usan la misma pantalla

const campoNombreSuplemento = document.getElementById("nombre-suplemento");
const campoCantidadSuplemento = document.getElementById("cantidad-suplemento");
const errorSuplemento = document.getElementById("error-suplemento");
const botonGuardarSuplemento = document.getElementById("boton-guardar-suplemento");
const botonBorrarSuplemento = document.getElementById("boton-borrar-suplemento");

let suplementoEnEdicion = null; // null = uno nuevo

// Las opciones de momento del día, con el mismo aspecto que las de "Crear ejercicio"
MOMENTOS.forEach(function (momento) {
  const opcion = document.createElement("label");
  opcion.className = "opcion-medicion";
  const boton = document.createElement("input");
  boton.type = "radio";
  boton.name = "momento";
  boton.value = momento.id;
  const texto = document.createElement("span");
  texto.className = "opcion-titulo";
  texto.textContent = momento.nombre;
  opcion.appendChild(boton);
  opcion.appendChild(texto);
  document.getElementById("opciones-momento").appendChild(opcion);
});

function abrirFormularioSuplemento(suplemento) {
  suplementoEnEdicion = suplemento;
  document.getElementById("titulo-suplemento").textContent = suplemento ? "Editar suplemento" : "Añadir suplemento";
  campoNombreSuplemento.value = suplemento ? suplemento.nombre : "";
  campoCantidadSuplemento.value = suplemento ? suplemento.cantidad : "";
  const momento = suplemento ? suplemento.momento : MOMENTOS[0].id;
  document.querySelectorAll("#opciones-momento input").forEach(function (boton) {
    boton.checked = boton.value === momento;
  });
  document.getElementById("acciones-suplemento").hidden = !suplemento;
  errorSuplemento.hidden = true;
  botonGuardarSuplemento.disabled = false;
  botonBorrarSuplemento.disabled = false;
}

document.getElementById("formulario-suplemento").addEventListener("submit", function (evento) {
  evento.preventDefault(); // Que el formulario no recargue la página
  if (botonGuardarSuplemento.disabled) {
    return; // Ya se ha guardado (por ejemplo, con un doble toque)
  }

  const nombre = campoNombreSuplemento.value.trim();
  if (nombre === "") {
    mostrarError(errorSuplemento, "Escribe el nombre del suplemento.");
    return;
  }

  const suplemento = {
    id: suplementoEnEdicion ? suplementoEnEdicion.id : "s" + Date.now(),
    nombre: nombre,
    cantidad: campoCantidadSuplemento.value.trim(),
    momento: document.querySelector("#opciones-momento input:checked").value,
    creado: suplementoEnEdicion ? suplementoEnEdicion.creado : claveHoy(),
    borrado: null
  };
  if (!guardarSuplemento(suplemento)) {
    mostrarError(errorSuplemento, "No se ha podido guardar. Puede que tu navegador no permita guardar datos.");
    return;
  }
  botonGuardarSuplemento.disabled = true;
  volver();
});

campoNombreSuplemento.addEventListener("input", function () {
  errorSuplemento.hidden = true;
});

// "Borrar suplemento": no se quita de la lista guardada, solo se apunta
// qué día se borró, para que el resumen de los días pasados siga bien
botonBorrarSuplemento.addEventListener("click", function () {
  if (!confirm("¿Seguro que quieres borrar «" + suplementoEnEdicion.nombre + "»? No se puede deshacer. Los días anteriores se quedan como están.")) {
    return;
  }
  if (!guardarSuplemento({ ...suplementoEnEdicion, borrado: claveHoy() })) {
    mostrarError(errorSuplemento, "No se ha podido borrar. Puede que tu navegador no permita guardar datos.");
    return;
  }
  botonBorrarSuplemento.disabled = true;
  mostrarAvisoBreve("Suplemento borrado");
  volver();
});


// ============================================================
// RECORDATORIOS EN EL CALENDARIO
// La app no puede avisar por sí sola sin un servidor. En su lugar, crea
// aquí mismo, en el móvil, un archivo de calendario (.ics) con un evento
// diario y su alarma por cada momento del día que tenga suplementos. La
// persona lo añade a su Calendario, y es el Calendario quien avisa.
//
// En "ajustes" se guardan las horas elegidas y un contador:
//   { horasSuplementos: { manana: "08:00", ... }, secuenciaRecordatorios: 3 }
// El contador sube cada vez que se crea el archivo: con él (SEQUENCE) y
// con el identificador fijo de cada evento (UID), el Calendario puede
// saber que es una versión nueva del mismo evento.
// ============================================================
const ARCHIVO_RECORDATORIOS = "recordatorios-suplementos.ics";

const errorRecordatorios = document.getElementById("error-recordatorios");
const exitoRecordatorios = document.getElementById("exito-recordatorios");
const botonCompartirRecordatorios = document.getElementById("boton-compartir-recordatorios");

let archivoRecordatorios = null; // El último creado, para poder compartirlo sin crear otro

// Los ajustes guardados. Lo que falte se completa con lo que viene de serie.
function leerAjustes() {
  const guardados = leerDatos(CLAVE_AJUSTES) || {};
  const horas = {};
  MOMENTOS.forEach(function (momento) {
    horas[momento.id] = momento.hora;
  });
  return {
    ...guardados,
    horasSuplementos: { ...horas, ...guardados.horasSuplementos },
    secuenciaRecordatorios: guardados.secuenciaRecordatorios || 0
  };
}

// "08:00", de 00:00 a 23:59
function esHora(valor) {
  return typeof valor === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor);
}

// Los momentos del día que tienen suplementos: [{ id, nombre, hora, suplementos }]
function momentosConSuplementos() {
  const suplementos = suplementosActuales();
  return MOMENTOS.map(function (momento) {
    return {
      ...momento,
      suplementos: suplementos.filter(function (suplemento) { return suplemento.momento === momento.id; })
    };
  }).filter(function (momento) {
    return momento.suplementos.length > 0;
  });
}

// ---------- El archivo .ics ----------

// En un .ics, estos signos llevan una barra delante
function textoIcs(texto) {
  return texto.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
}

// Una línea de un .ics ocupa 75 bytes como mucho; si es más larga, sigue
// en la siguiente, que empieza con un espacio
function partirLineaIcs(linea) {
  const codificador = new TextEncoder();
  let resultado = "";
  let ocupado = 0;
  for (const letra of linea) {
    const bytes = codificador.encode(letra).length;
    if (ocupado + bytes > 75) {
      resultado += "\r\n ";
      ocupado = 1;
    }
    resultado += letra;
    ocupado += bytes;
  }
  return resultado;
}

// El texto del archivo. La hora va sin zona horaria ("flotante"), para que
// el aviso suene a esa hora del reloj aunque se viaje.
function crearIcs(momentos, horas, secuencia) {
  const hoy = claveHoy().replace(/-/g, "");
  const ahora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""); // "20261020T083000Z"
  const lineas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OneStep//Suplementos//ES", "CALSCALE:GREGORIAN"];

  momentos.forEach(function (momento) {
    const titulo = textoIcs("Suplementos (" + momento.nombre + ")");
    const descripcion = momento.suplementos.map(function (suplemento) {
      return suplemento.nombre + (suplemento.cantidad ? ": " + suplemento.cantidad : "");
    }).join("\n");
    lineas.push(
      "BEGIN:VEVENT",
      "UID:suplementos-" + momento.id + "@onestep",
      "SEQUENCE:" + secuencia,
      "DTSTAMP:" + ahora,
      "LAST-MODIFIED:" + ahora,
      "DTSTART:" + hoy + "T" + horas[momento.id].replace(":", "") + "00",
      "DURATION:PT15M",
      "RRULE:FREQ=DAILY",
      "SUMMARY:" + titulo,
      "DESCRIPTION:" + textoIcs(descripcion),
      "TRANSP:TRANSPARENT", // No sale como "ocupado"
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + titulo,
      "TRIGGER:PT0S", // Justo a la hora del evento
      "END:VALARM",
      "END:VEVENT"
    );
  });

  lineas.push("END:VCALENDAR");
  return lineas.map(partirLineaIcs).join("\r\n") + "\r\n";
}

// ---------- Descargar o compartir ----------

// Si la app está abierta desde el icono de la pantalla de inicio. Ahí las
// descargas del iPhone no funcionan bien, y se usa el menú de compartir.
function abiertaDesdeElIcono() {
  return navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

function sePuedeCompartir(archivo) {
  return Boolean(navigator.canShare) && navigator.canShare({ files: [archivo] });
}

function compartirRecordatorios() {
  return navigator.share({ files: [archivoRecordatorios] }).catch(function (error) {
    if (error.name !== "AbortError") { // AbortError: se cerró el menú, no pasa nada
      mostrarError(errorRecordatorios, "No se ha podido compartir el archivo. Prueba a abrir la app en Safari y créalo desde allí.");
    }
  });
}

// ---------- Pantalla ----------

function abrirRecordatorios() {
  const horas = leerAjustes().horasSuplementos;
  const contenedor = document.getElementById("horas-recordatorios");
  contenedor.innerHTML = "";
  momentosConSuplementos().forEach(function (momento) {
    const etiqueta = document.createElement("label");
    etiqueta.className = "hora-recordatorio";
    const nombre = document.createElement("span");
    nombre.textContent = momento.nombre;
    const campo = document.createElement("input");
    campo.type = "time";
    campo.className = "campo campo-fecha";
    campo.value = horas[momento.id];
    campo.dataset.momento = momento.id;
    // Si se cambia una hora, el archivo ya creado no vale
    campo.addEventListener("input", olvidarRecordatorios);
    etiqueta.appendChild(nombre);
    etiqueta.appendChild(campo);
    contenedor.appendChild(etiqueta);
  });
  document.getElementById("paso-abrir-archivo").textContent = abiertaDesdeElIcono()
    ? "En el menú de compartir, elige Calendario si aparece. Si no, elige «Guardar en Archivos» y abre el archivo desde la app Archivos."
    : "Cuando se descargue, abre el archivo desde las descargas de Safari (el botón con una flecha hacia abajo).";
  olvidarRecordatorios();
}

function olvidarRecordatorios() {
  archivoRecordatorios = null;
  errorRecordatorios.hidden = true;
  exitoRecordatorios.hidden = true;
  botonCompartirRecordatorios.hidden = true;
}

document.getElementById("formulario-recordatorios").addEventListener("submit", function (evento) {
  evento.preventDefault(); // Que el formulario no recargue la página
  olvidarRecordatorios();

  const ajustes = leerAjustes();
  for (const campo of document.querySelectorAll("#horas-recordatorios input")) {
    const hora = campo.value.slice(0, 5); // Por si el navegador añade los segundos
    if (!esHora(hora)) {
      mostrarError(errorRecordatorios, "Elige una hora para cada momento del día.");
      return;
    }
    ajustes.horasSuplementos[campo.dataset.momento] = hora;
  }
  ajustes.secuenciaRecordatorios++;
  if (!guardarDatos(CLAVE_AJUSTES, ajustes)) {
    mostrarError(errorRecordatorios, "No se han podido guardar las horas. Puede que tu navegador no permita guardar datos.");
    return;
  }

  const texto = crearIcs(momentosConSuplementos(), ajustes.horasSuplementos, ajustes.secuenciaRecordatorios);
  archivoRecordatorios = new File([texto], ARCHIVO_RECORDATORIOS, { type: "text/calendar" });

  const compartible = sePuedeCompartir(archivoRecordatorios);
  if (abiertaDesdeElIcono() && compartible) {
    compartirRecordatorios();
  } else {
    descargarArchivo(archivoRecordatorios);
  }
  exitoRecordatorios.textContent = "Archivo creado. Ahora añádelo al Calendario con los pasos de abajo.";
  exitoRecordatorios.hidden = false;
  botonCompartirRecordatorios.hidden = !compartible;
});

botonCompartirRecordatorios.addEventListener("click", function () {
  errorRecordatorios.hidden = true;
  compartirRecordatorios();
});


// ============================================================
// COPIA DE SEGURIDAD
// "Exportar" crea un archivo con las rutinas, los ejercicios propios, los
// entrenamientos, los pesos, los suplementos (con sus marcas) y los
// ajustes (las horas de los recordatorios). "Importar" lo lee y reemplaza los datos actuales.
// El archivo lleva el número de versión del formato, así que una copia
// antigua se puede convertir al formato nuevo con actualizarFormato().
// El entrenamiento en curso (si lo hay) no entra en la copia ni se toca.
// ============================================================
const TIPO_COPIA = "copia-de-seguridad-mi-app-gym";

// Los datos que entran en la copia, y cómo se comprueba cada elemento
const CLAVES_COPIA = [CLAVE_MIS_RUTINAS, CLAVE_MIS_EJERCICIOS, CLAVE_ENTRENAMIENTOS, CLAVE_PESOS, CLAVE_SUPLEMENTOS, CLAVE_MARCAS_SUPLEMENTOS, CLAVE_AJUSTES];

// Lo que se añadió a la app más tarde: una copia antigua puede no tenerlo.
// No es un error: al importarla, esos datos del dispositivo no se tocan.
const CLAVES_OPCIONALES = [CLAVE_PESOS, CLAVE_SUPLEMENTOS, CLAVE_MARCAS_SUPLEMENTOS, CLAVE_AJUSTES];

// "1 rutina", "3 rutinas"...
function cantidad(numero, singular, plural) {
  return numero === 1 ? "1 " + singular : numero + " " + plural;
}

// "2 rutinas, 1 ejercicio propio, 5 entrenamientos y 8 registros de peso".
// (Lo que no tenga una copia antigua no se nombra.)
function textoDatos(datos) {
  const partes = [
    cantidad(datos[CLAVE_MIS_RUTINAS].length, "rutina", "rutinas"),
    cantidad(datos[CLAVE_MIS_EJERCICIOS].length, "ejercicio propio", "ejercicios propios"),
    cantidad(datos[CLAVE_ENTRENAMIENTOS].length, "entrenamiento", "entrenamientos")
  ];
  if (datos[CLAVE_PESOS]) {
    partes.push(cantidad(datos[CLAVE_PESOS].length, "registro de peso", "registros de peso"));
  }
  if (datos[CLAVE_SUPLEMENTOS]) {
    const actuales = datos[CLAVE_SUPLEMENTOS].filter(function (suplemento) { return suplemento.borrado === null; });
    partes.push(cantidad(actuales.length, "suplemento", "suplementos"));
  }
  return partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1];
}

function datosActuales() {
  const datos = {};
  CLAVES_COPIA.forEach(function (clave) {
    datos[clave] = clave === CLAVE_AJUSTES ? leerAjustes() : leerLista(clave); // Los ajustes no son una lista
  });
  return datos;
}

// Al entrar en la pantalla: mensajes ocultos y resumen de lo que hay guardado
function abrirCopia() {
  document.getElementById("error-copia").hidden = true;
  document.getElementById("exito-copia").hidden = true;
  document.getElementById("datos-actuales").textContent = "Ahora tienes " + textoDatos(datosActuales()) + ".";
}

function mostrarExito(mensaje) {
  document.getElementById("error-copia").hidden = true;
  const exito = document.getElementById("exito-copia");
  exito.textContent = mensaje;
  exito.hidden = false;
}

function mostrarErrorCopia(mensaje) {
  document.getElementById("exito-copia").hidden = true;
  mostrarError(document.getElementById("error-copia"), mensaje);
}

// ---------- Exportar ----------

// "Exportar datos": crea el archivo y lo descarga.
// En el móvil se abre el menú de compartir (para guardarlo en Archivos,
// mandarlo por correo...), si el navegador lo permite con este tipo de archivo.
async function exportarDatos() {
  const copia = {
    tipo: TIPO_COPIA,
    version: VERSION_DATOS,
    fecha: new Date().toISOString(),
    datos: datosActuales()
  };
  const nombreArchivo = "copia-gym-" + claveDia(new Date()) + ".json";
  const archivo = new File([JSON.stringify(copia, null, 2)], nombreArchivo, { type: "application/json" });

  const esMovil = window.matchMedia("(pointer: coarse)").matches;
  if (esMovil && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: "Copia de seguridad" });
      mostrarExito("Copia creada. Guárdala en un sitio seguro.");
      return;
    } catch (error) {
      if (error.name === "AbortError") {
        return; // La persona cerró el menú de compartir: no pasa nada
      }
      // Si compartir falla por otro motivo, se descarga de la forma normal
    }
  }

  descargarArchivo(archivo);
  mostrarExito("Copia descargada: " + nombreArchivo + ". Guárdala en un sitio seguro.");
}

document.getElementById("boton-exportar").addEventListener("click", exportarDatos);

// Descarga un archivo creado en el móvil, con un enlace invisible
function descargarArchivo(archivo) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = archivo.name;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  // Se deja un minuto, porque Safari pregunta antes de descargar
  setTimeout(function () {
    URL.revokeObjectURL(enlace.href);
  }, 60000);
}

// ---------- Comprobar un archivo ----------

function esTexto(valor) {
  return typeof valor === "string" && valor !== "";
}

function esFecha(valor) {
  return typeof valor === "string" && !isNaN(Date.parse(valor));
}

function esMedicion(valor) {
  return Object.prototype.hasOwnProperty.call(NOMBRES_MEDICION, valor);
}

function esListaDe(valor, comprobar) {
  return Array.isArray(valor) && valor.every(comprobar);
}

function esRutinaValida(rutina) {
  return Boolean(rutina) && esTexto(rutina.id) && esTexto(rutina.nombre) && esListaDe(rutina.ejercicios, esTexto);
}

function esEjercicioValido(ejercicio) {
  return Boolean(ejercicio) && esTexto(ejercicio.id) && esTexto(ejercicio.nombre) &&
    typeof ejercicio.grupo === "string" && esMedicion(ejercicio.medicion);
}

// Una serie guardada tiene su número de serie (1, 2, 3...) y números en
// los campos de su tipo: { numero: 1, kg: 40, reps: 10 }.
// Las copias antiguas, sin número, ya llegan aquí con él (actualizarFormato).
function esSerieValida(serie, medicion) {
  return Boolean(serie) && Number.isInteger(serie.numero) && serie.numero >= 1 && camposDe(medicion).every(function (campo) {
    return typeof serie[campo.nombre] === "number" && isFinite(serie[campo.nombre]);
  });
}

function esEntrenamientoValido(entrenamiento) {
  return Boolean(entrenamiento) && esTexto(entrenamiento.id) &&
    esFecha(entrenamiento.fecha) && esFecha(entrenamiento.inicio) &&
    // Duración en segundos, o null si no se sabe (las copias antiguas ya llegan con ella calculada)
    (entrenamiento.duracion === null || (typeof entrenamiento.duracion === "number" && isFinite(entrenamiento.duracion) && entrenamiento.duracion >= 0)) &&
    Boolean(entrenamiento.rutina) && typeof entrenamiento.rutina.nombre === "string" &&
    esListaDe(entrenamiento.ejercicios, function (ejercicio) {
      return Boolean(ejercicio) && esTexto(ejercicio.id) && esTexto(ejercicio.nombre) && esMedicion(ejercicio.medicion) &&
        typeof ejercicio.nota === "string" && // Las copias antiguas, sin notas, ya llegan aquí con nota "" (actualizarFormato)
        esListaDe(ejercicio.series, function (serie) {
          return esSerieValida(serie, ejercicio.medicion);
        });
    });
}

// Un registro de peso: un día que existe y un número entre los límites.
// Además, no puede haber otro del mismo día antes en la lista.
function esPesoValido(registro, posicion, lista) {
  return Boolean(registro) && esClaveDia(registro.fecha) &&
    typeof registro.kg === "number" && registro.kg >= PESO_MINIMO && registro.kg <= PESO_MAXIMO &&
    lista.findIndex(function (otro) { return otro.fecha === registro.fecha; }) === posicion;
}

function esSuplementoValido(suplemento, posicion, lista) {
  return Boolean(suplemento) && esTexto(suplemento.id) && esTexto(suplemento.nombre) && typeof suplemento.cantidad === "string" &&
    MOMENTOS.some(function (momento) { return momento.id === suplemento.momento; }) &&
    esClaveDia(suplemento.creado) && (suplemento.borrado === null || esClaveDia(suplemento.borrado)) &&
    lista.findIndex(function (otro) { return Boolean(otro) && otro.id === suplemento.id; }) === posicion; // Sin ids repetidos
}

// Las marcas de un día: uno por fecha
function esMarcaValida(marcas, posicion, lista) {
  return Boolean(marcas) && esClaveDia(marcas.fecha) && esListaDe(marcas.tomados, esTexto) &&
    lista.findIndex(function (otras) { return Boolean(otras) && otras.fecha === marcas.fecha; }) === posicion;
}

function sonAjustesValidos(ajustes) {
  return Boolean(ajustes) && Boolean(ajustes.horasSuplementos) &&
    MOMENTOS.every(function (momento) { return esHora(ajustes.horasSuplementos[momento.id]); }) &&
    Number.isInteger(ajustes.secuenciaRecordatorios) && ajustes.secuenciaRecordatorios >= 0;
}

const COMPROBAR_COPIA = {};
COMPROBAR_COPIA[CLAVE_PESOS] = esPesoValido;
COMPROBAR_COPIA[CLAVE_SUPLEMENTOS] = esSuplementoValido;
COMPROBAR_COPIA[CLAVE_MARCAS_SUPLEMENTOS] = esMarcaValida;
COMPROBAR_COPIA[CLAVE_MIS_RUTINAS] = esRutinaValida;
COMPROBAR_COPIA[CLAVE_MIS_EJERCICIOS] = esEjercicioValido;
COMPROBAR_COPIA[CLAVE_ENTRENAMIENTOS] = esEntrenamientoValido;

// Lee el texto de un archivo de copia. Devuelve { datos } si es válido
// (ya convertido al formato actual) o { error } con un mensaje si no lo es.
function comprobarCopia(texto) {
  let copia;
  try {
    copia = JSON.parse(texto);
  } catch (error) {
    return { error: "Este archivo no es una copia de seguridad de la app." };
  }

  if (!copia || copia.tipo !== TIPO_COPIA || typeof copia.version !== "number" || !copia.datos) {
    return { error: "Este archivo no es una copia de seguridad de la app." };
  }
  if (copia.version > VERSION_DATOS) {
    return { error: "Esta copia es de una versión más nueva de la app. Actualiza la app (recarga la página) e inténtalo de nuevo." };
  }

  const datos = {};
  for (const clave of CLAVES_COPIA) {
    if (CLAVES_OPCIONALES.includes(clave) && copia.datos[clave] === undefined) {
      continue; // Copia antigua: no se pone en "datos", y al importar no se toca lo que haya
    }
    const dato = actualizarFormato(clave, copia.version, copia.datos[clave]);
    const valido = clave === CLAVE_AJUSTES ? sonAjustesValidos(dato) : esListaDe(dato, COMPROBAR_COPIA[clave]);
    if (!valido) {
      return { error: "El archivo está dañado o incompleto. No se ha cambiado nada." };
    }
    datos[clave] = dato;
  }
  // Los suplementos y sus marcas van siempre juntos
  if (Boolean(datos[CLAVE_SUPLEMENTOS]) !== Boolean(datos[CLAVE_MARCAS_SUPLEMENTOS])) {
    return { error: "El archivo está dañado o incompleto. No se ha cambiado nada." };
  }
  return { datos: datos };
}

// ---------- Importar ----------

const campoArchivo = document.getElementById("archivo-importar");

// "Importar datos" abre el selector de archivos
document.getElementById("boton-importar").addEventListener("click", function () {
  campoArchivo.click();
});

// Cuando se elige un archivo: se comprueba, se pide confirmación y se reemplazan los datos
campoArchivo.addEventListener("change", async function () {
  const archivo = campoArchivo.files[0];
  campoArchivo.value = ""; // Así se puede volver a elegir el mismo archivo
  if (!archivo) {
    return;
  }

  let texto;
  try {
    texto = await archivo.text();
  } catch (error) {
    mostrarErrorCopia("No se ha podido leer el archivo.");
    return;
  }

  const resultado = comprobarCopia(texto);
  if (resultado.error) {
    mostrarErrorCopia(resultado.error);
    return;
  }

  // Solo se reemplaza lo que trae el archivo
  const claves = Object.keys(resultado.datos);
  const actuales = datosActuales();
  const seQuedan = []; // Lo que hay en el dispositivo y no trae el archivo
  if (!claves.includes(CLAVE_PESOS) && actuales[CLAVE_PESOS].length > 0) {
    seQuedan.push("registros de peso");
  }
  if (!claves.includes(CLAVE_SUPLEMENTOS) && actuales[CLAVE_SUPLEMENTOS].length > 0) {
    seQuedan.push("suplementos");
  }
  if (!claves.includes(CLAVE_AJUSTES) && actuales[CLAVE_AJUSTES].secuenciaRecordatorios > 0) {
    seQuedan.push("horas de recordatorios");
  }
  // El contador de los recordatorios nunca baja: si bajara, el Calendario
  // tomaría el próximo archivo por uno más antiguo
  if (claves.includes(CLAVE_AJUSTES)) {
    resultado.datos[CLAVE_AJUSTES].secuenciaRecordatorios = Math.max(
      resultado.datos[CLAVE_AJUSTES].secuenciaRecordatorios, actuales[CLAVE_AJUSTES].secuenciaRecordatorios);
  }
  CLAVES_OPCIONALES.forEach(function (clave) {
    if (!claves.includes(clave)) {
      delete actuales[clave];
    }
  });

  const seguro = confirm(
    "Se reemplazarán " + (seQuedan.length > 0 ? "" : "TODOS ") + "tus datos actuales (" + textoDatos(actuales) + ") " +
    "por los del archivo (" + textoDatos(resultado.datos) + "). " +
    (seQuedan.length > 0 ? "El archivo no tiene " + seQuedan.join(" ni ") + ": lo que tengas de eso se queda como está. " : "") +
    "Esto no se puede deshacer. ¿Continuar?"
  );
  if (!seguro) {
    return;
  }

  // Se guarda lo que había, para dejarlo como estaba si algo falla a medias
  const anteriores = claves.map(leerDatos);
  const todoGuardado = claves.every(function (clave) {
    return guardarDatos(clave, resultado.datos[clave]);
  });

  if (!todoGuardado) {
    claves.forEach(function (clave, posicion) {
      if (anteriores[posicion] === null) {
        borrarDatos(clave);
      } else {
        guardarDatos(clave, anteriores[posicion]);
      }
    });
    mostrarErrorCopia("No se ha podido importar. Puede que tu navegador no permita guardar datos. No se ha cambiado nada.");
    return;
  }

  abrirCopia(); // Actualiza el resumen de lo que hay guardado
  mostrarExito("Datos importados: " + textoDatos(resultado.datos) + ".");
});


// ============================================================
// NOMBRE DE LA APP
// El nombre está en marca.js (NOMBRE_APP). Aquí se pone en la página:
// en lo que tiene el atributo data-nombre-app y en el logo del inicio.
// ============================================================
document.querySelectorAll("[data-nombre-app]").forEach(function (elemento) {
  elemento.textContent = NOMBRE_APP;
});
document.getElementById("logo-inicio").alt = NOMBRE_APP;

// La versión de la app (VERSION_APP, también en marca.js), al final de
// "Copia de seguridad"
document.getElementById("version-app").textContent = "Versión " + VERSION_APP;


// ============================================================
// INICIO
// Si hay un entrenamiento sin terminar, se ofrece continuarlo.
// ============================================================
function pintarInicio() {
  document.getElementById("aviso-continuar").hidden = !entrenamientoEnCurso;
  if (entrenamientoEnCurso) {
    document.getElementById("continuar-nombre").textContent = entrenamientoEnCurso.rutina.nombre;
  }
}

document.getElementById("boton-continuar").addEventListener("click", function () {
  irA("entrenamiento");
});

// ---------- Aviso de entrenamiento muy largo ----------
// Si al abrir la app (o al volver a ella) hay un entrenamiento que empezó
// hace más de 4 horas, seguramente se olvidó terminarlo. Se pregunta qué
// hacer. Si se elige continuar, se apunta en el entrenamiento
// (avisoLargoRespondido) para no volver a preguntar.

const HORAS_AVISO_LARGO = 4;
const ventanaLargo = document.getElementById("ventana-entreno-largo");

function avisarSiEsMuyLargo() {
  if (!entrenamientoEnCurso || entrenamientoEnCurso.avisoLargoRespondido || ventanaLargo.open || ventanaDuracion.open) {
    return;
  }
  const segundos = segundosDesde(entrenamientoEnCurso.inicio);
  if (segundos < HORAS_AVISO_LARGO * 3600) {
    return;
  }
  document.getElementById("largo-nombre").textContent = entrenamientoEnCurso.rutina.nombre;
  document.getElementById("largo-tiempo").textContent = textoDuracion(segundos);
  ventanaLargo.showModal();
}

// Lleva al entrenamiento en curso, si no se está ya en él
function irAlEntrenamiento() {
  if (pantallaActual().id !== "pantalla-entrenamiento") {
    irA("entrenamiento");
  }
}

document.getElementById("boton-largo-continuar").addEventListener("click", function () {
  ventanaLargo.close();
  entrenamientoEnCurso.avisoLargoRespondido = true;
  guardarEntrenamientoEnCurso();
  irAlEntrenamiento();
});

// "Terminarlo ahora": lo mismo que "Terminar entrenamiento"; después sale
// la ventana para corregir la duración
document.getElementById("boton-largo-terminar").addEventListener("click", function () {
  ventanaLargo.close();
  irAlEntrenamiento();
  terminarEntrenamiento();
  const error = document.getElementById("error-entreno");
  if (!error.hidden) {
    error.scrollIntoView({ block: "center" }); // Por ejemplo, si no hay ninguna serie hecha
  }
});

// Al volver a la app (después de bloquear el móvil o cambiar de aplicación)
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible") {
    return;
  }
  if (temporizadorCronometro) {
    actualizarCronometro(); // Para que no se vea un momento el tiempo de antes
  }
  avisarSiEsMuyLargo();
});


// ============================================================
// NAVEGACIÓN ENTRE PANTALLAS
// Cada pantalla tiene un nombre corto, que es el que aparece al final
// de la dirección de la página (por ejemplo: index.html#rutinas).
//   - id: la <section> del HTML que se muestra
//   - padre: la pantalla a la que lleva "Volver" si se abrió la página
//            directamente en esta pantalla
//   - alEntrar: lo que hay que preparar cada vez que se muestra
// ============================================================
const PANTALLAS = {
  inicio: { id: "pantalla-inicio", alEntrar: pintarInicio },
  rutinas: { id: "pantalla-rutinas", padre: "inicio", alEntrar: pintarRutinas },
  "crear-rutina": { id: "pantalla-crear-rutina", padre: "rutinas", alEntrar: abrirCrearRutina },
  "buscar-ejercicio": {
    id: "pantalla-anadir-ejercicio",
    padre: "crear-rutina",
    alEntrar: function () { abrirBuscador({ modo: "rutina" }); }
  },
  "nuevo-ejercicio": {
    id: "pantalla-nuevo-ejercicio",
    padre: "buscar-ejercicio",
    alEntrar: function () { abrirNuevoEjercicio({ modo: "rutina" }); }
  },
  entrenar: { id: "pantalla-elegir-rutina", padre: "inicio", alEntrar: pintarElegirRutina },
  entrenamiento: { id: "pantalla-entrenamiento", padre: "inicio", alEntrar: pintarEntrenamiento },
  historial: { id: "pantalla-historial", padre: "inicio", alEntrar: pintarHistorial },
  progreso: { id: "pantalla-progreso", padre: "inicio", alEntrar: abrirProgreso },
  peso: { id: "pantalla-peso", padre: "inicio", alEntrar: abrirPeso },
  suplementos: { id: "pantalla-suplementos", padre: "inicio", alEntrar: pintarSuplementos },
  recordatorios: { id: "pantalla-recordatorios", padre: "suplementos", alEntrar: abrirRecordatorios },
  "suplemento-nuevo": {
    id: "pantalla-suplemento",
    padre: "suplementos",
    alEntrar: function () { abrirFormularioSuplemento(null); }
  },
  copia: { id: "pantalla-copia", padre: "inicio", alEntrar: abrirCopia }
};

// Averigua qué pantalla toca según la dirección.
// Las rutinas usan nombres como "predeterminada-cuerpo-completo-a" o "mia-r123",
// y la edición de una rutina propia, "editar-mia-r123".
// Un entrenamiento guardado usa "resumen-t123" justo al terminarlo
// y "historial-t123" cuando se abre desde el historial.
// El calendario de otro mes usa "progreso-2026-09" (y "progreso-2026-09-14" con un día elegido).
function pantallaActual() {
  const nombre = location.hash.slice(1);

  const progreso = nombre.match(/^progreso-(\d{4})-(\d{2})(-\d{2})?$/);
  if (progreso) {
    const anio = Number(progreso[1]);
    const mes = Number(progreso[2]) - 1;
    if (mes >= 0 && mes <= 11) {
      return {
        id: "pantalla-progreso",
        padre: "inicio",
        alEntrar: function () {
          pintarProgreso(anio, mes, progreso[3] ? nombre.slice("progreso-".length) : null);
        }
      };
    }
    return PANTALLAS.progreso;
  }

  // Sin entrenamiento en curso, toca elegir una rutina para empezar uno
  if (nombre === "entrenamiento" && !entrenamientoEnCurso) {
    return PANTALLAS.entrenar;
  }

  // Buscar o crear un ejercicio para el entrenamiento en curso:
  // "entrenamiento-anadir-buscar", "entrenamiento-anadir-crear" (añadirlo al final),
  // "entrenamiento-reemplazar-buscar-2", "entrenamiento-reemplazar-crear-2" (ponerlo en lugar del 2.º)
  const cambio = nombre.match(/^entrenamiento-(anadir|reemplazar)-(buscar|crear)(?:-(\d+))?$/);
  if (cambio) {
    const destino = cambio[1] === "anadir" ? { modo: "anadir" } : { modo: "reemplazar", numero: Number(cambio[3]) };
    const valido = Boolean(entrenamientoEnCurso) &&
      (destino.modo === "anadir" ? !cambio[3] : Boolean(entrenamientoEnCurso.ejercicios[destino.numero - 1]));
    if (!valido) {
      return entrenamientoEnCurso ? PANTALLAS.entrenamiento : PANTALLAS.entrenar;
    }
    const buscar = cambio[2] === "buscar";
    return {
      id: buscar ? "pantalla-anadir-ejercicio" : "pantalla-nuevo-ejercicio",
      // Al crear uno para añadir, "Volver" lleva a "Añadir ejercicio";
      // al reemplazar, el formulario sustituyó a esa pantalla
      padre: !buscar && destino.modo === "anadir" ? "entrenamiento-anadir-buscar" : "entrenamiento",
      alEntrar: function () {
        if (buscar) {
          abrirBuscador(destino);
        } else {
          abrirNuevoEjercicio(destino);
        }
      }
    };
  }

  const guardado = nombre.match(/^(resumen|historial)-(.+)$/);
  if (guardado) {
    const recienTerminado = guardado[1] === "resumen";
    const entrenamiento = leerLista(CLAVE_ENTRENAMIENTOS).find(function (posible) {
      return posible.id === guardado[2];
    });
    if (entrenamiento) {
      return {
        id: "pantalla-resumen",
        padre: recienTerminado ? "inicio" : "historial",
        alEntrar: function () {
          pintarResumen(entrenamiento, recienTerminado);
        }
      };
    }
    return recienTerminado ? PANTALLAS.inicio : PANTALLAS.historial;
  }

  // Sin suplementos no hay nada que recordar
  if (nombre === "recordatorios" && suplementosActuales().length === 0) {
    return PANTALLAS.suplementos;
  }

  // Editar un suplemento: "suplemento-editar-s123"
  const edicionSuplemento = nombre.match(/^suplemento-editar-(.+)$/);
  if (edicionSuplemento) {
    const suplemento = buscarSuplemento(edicionSuplemento[1]);
    if (!suplemento) {
      return PANTALLAS.suplementos;
    }
    return {
      id: "pantalla-suplemento",
      padre: "suplementos",
      alEntrar: function () { abrirFormularioSuplemento(suplemento); }
    };
  }

  // El progreso de un ejercicio: "ejercicio-press-banca"
  const progresoEjercicio = nombre.match(/^ejercicio-(.+)$/);
  if (progresoEjercicio) {
    const ejercicio = ejercicioParaProgreso(progresoEjercicio[1]);
    if (ejercicio === null) {
      return PANTALLAS.rutinas;
    }
    return {
      id: "pantalla-ejercicio",
      padre: "rutinas",
      alEntrar: function () {
        pintarProgresoEjercicio(ejercicio);
      }
    };
  }

  const edicion = nombre.match(/^editar-mia-(.+)$/);
  if (edicion) {
    const rutina = buscarRutina("mia", edicion[1]);
    if (rutina) {
      return {
        id: "pantalla-crear-rutina",
        padre: "mia-" + rutina.id,
        alEntrar: function () {
          // Si se ha recargado la página, los datos aún no están cargados
          if (idRutinaEnEdicion !== rutina.id) {
            empezarEdicion(rutina);
          }
          pintarCrearRutina();
        }
      };
    }
    return PANTALLAS.rutinas;
  }

  const partes = nombre.match(/^(predeterminada|mia)-(.+)$/);
  if (partes) {
    const rutina = buscarRutina(partes[1], partes[2]);
    if (rutina) {
      return {
        id: "pantalla-detalle",
        padre: "rutinas",
        alEntrar: function () {
          pintarDetalle(rutina, partes[1]);
        }
      };
    }
    return PANTALLAS.rutinas;
  }

  return PANTALLAS[nombre] || PANTALLAS.inicio;
}

// Muestra la pantalla que indica la dirección y oculta las demás
function mostrarPantallaActual() {
  const pantalla = pantallaActual();

  // El cronómetro solo corre en la pantalla del entrenamiento (se vuelve a
  // poner en marcha al entrar), y las ventanas no se quedan abiertas
  // encima de otra pantalla (por ejemplo, al usar la flecha de atrás)
  detenerCronometro();
  document.querySelectorAll("dialog.ventana[open]").forEach(function (ventana) {
    ventana.close();
  });

  document.querySelectorAll(".pantalla").forEach(function (seccion) {
    seccion.hidden = seccion.id !== pantalla.id;
    seccion.classList.remove("saliendo");
  });

  window.scrollTo(0, 0);

  if (pantalla.alEntrar) {
    pantalla.alEntrar();
  }
}

// Va a otra pantalla. Se apunta en el historial del navegador que
// hemos llegado desde dentro de la app, para que "Volver" sepa qué hacer.
function irA(nombre) {
  history.pushState({ dentroDeLaApp: true }, "", "#" + nombre);
  mostrarPantallaActual();
}

// Botón "Volver": si llegamos desde la app, hace lo mismo que la flecha
// de atrás del navegador. Si se abrió la página directamente en esta
// pantalla, va a su pantalla "padre".
// Las pantallas "hoja" ("Añadir ejercicio" y "Crear ejercicio") se van
// antes con una animación corta.
function volver() {
  const seccion = document.getElementById(pantallaActual().id);
  if (seccion.classList.contains("pantalla-hoja")) {
    salirConAnimacion(seccion, volverYa);
  } else {
    volverYa();
  }
}

// Espera a que termine la animación de salida (la clase "saliendo",
// en estilos.css) y después hace "despues"
let saliendoDePantalla = false;
function salirConAnimacion(seccion, despues) {
  if (saliendoDePantalla) {
    return; // Ya se está saliendo (por ejemplo, con un doble toque en "Listo")
  }
  saliendoDePantalla = true;
  seccion.classList.add("saliendo");

  let hecho = false;
  function terminar() {
    if (hecho) {
      return;
    }
    hecho = true;
    saliendoDePantalla = false;
    // Si mientras tanto se cambió de pantalla (con la flecha de atrás), no se hace nada más
    if (seccion.hidden) {
      seccion.classList.remove("saliendo");
      return;
    }
    despues(); // La clase "saliendo" la quita mostrarPantallaActual(), al ocultarla
  }
  seccion.addEventListener("animationend", terminar, { once: true });
  setTimeout(terminar, 300); // Por si la animación no llega a avisar
}

function volverYa() {
  if (history.state && history.state.dentroDeLaApp) {
    history.back();
  } else {
    history.replaceState(null, "", "#" + pantallaActual().padre);
    mostrarPantallaActual();
  }
}

document.querySelectorAll("[data-ir-a]").forEach(function (boton) {
  boton.addEventListener("click", function () {
    irA(boton.dataset.irA);
  });
});

document.querySelectorAll(".boton-volver").forEach(function (boton) {
  boton.addEventListener("click", volver);
});

// Cuando se usa la flecha de atrás (o adelante) del navegador
window.addEventListener("popstate", mostrarPantallaActual);

mostrarPantallaActual();
avisarSiEsMuyLargo();


// ============================================================
// FUNCIONAR SIN CONEXIÓN
// Se registra el service worker (sw.js), que guarda los archivos de la
// app para poder abrirla sin internet. Solo funciona cuando la app está
// publicada en una web (https); al abrir index.html directamente desde
// el ordenador no hace nada, y la app funciona igual.
// ============================================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () {
      // Si no se puede, la app sigue funcionando, solo que necesitará internet
    });
  });
}
