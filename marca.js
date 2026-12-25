// ============================================================
// NOMBRE DE LA APP
// Para cambiar el nombre, cámbialo solo aquí. Se usa en el título de la
// pestaña, en el nombre bajo el icono del iPhone, en el texto alternativo
// del logo de la cabecera y encima del calendario.
// (El archivo manifest.webmanifest no puede leer este código: allí hay
// que escribir también el nombre a mano, en "name" y "short_name".)
//
// Este archivo se carga en <head>, antes que nada, para que el título
// de la pestaña salga bien desde el principio.
// ============================================================
const NOMBRE_APP = "OneStep";

document.title = NOMBRE_APP;
document.querySelector('meta[name="apple-mobile-web-app-title"]').content = NOMBRE_APP;

// La versión de la app que ve la gente, al final de "Copia de seguridad".
// Para cambiarla, basta con cambiar este texto. "rc1" significa "candidata
// a versión final, número 1"; la definitiva sería "1.0".
// No tiene que ver con la versión de la caché (sw.js) ni con la del
// formato de los datos (app.js): cada una cambia por su cuenta.
const VERSION_APP = "1.0-rc1";
