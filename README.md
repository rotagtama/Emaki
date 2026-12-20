# Emaki 絵巻

> El rollo ilustrado de tu campaña.

Emaki es una web para llevar campañas de rol de mesa. Un Game Master crea sus campañas, programa las partidas e invita a su grupo. Cada jugador guarda sus personajes, juega las partidas con su hoja y deja escrito lo que pasó. La misma cuenta puede jugar en unas campañas y dirigir otras: **el rol no es de la cuenta, es de cada campaña**.

Es el proyecto integrador de 2.º de DAW de **Robinson Tamayo**, **Sara Cardeña** y **Breixo García**.

| | |
| --- | --- |
| Diseño (mockups y sistema de diseño) | [Figma · Emaki](https://www.figma.com/design/NvBjhugIfwl4Eldjby8j40) |
| Ideación, user journey y story map | [FigJam · proyecto integrador](https://www.figma.com/board/kVGk6nT2kMvDMO6QRAOuJ0/proyector-integrador) |
| Tablero del sprint | [Trello · Emaki](https://trello.com/b/FyAGAKej/emaki) |
| Código | [GitHub · rotagtama/Emaki](https://github.com/rotagtama/Emaki) |
| Memoria | [`Documentacion/Memoria/`](Documentacion/Memoria/) |

---

## Índice

1. [Estado del proyecto](#estado-del-proyecto)
2. [Tecnologías](#tecnologías)
3. [Puesta en marcha](#puesta-en-marcha)
4. [Usuarios y datos de prueba](#usuarios-y-datos-de-prueba)
5. [Cómo está organizado el código](#cómo-está-organizado-el-código)
6. [API](#api)
7. [Guía para el equipo](#guía-para-el-equipo)
8. [Problemas frecuentes](#problemas-frecuentes)
9. [Ramas y commits](#ramas-y-commits)

---

## Estado del proyecto

### Sprint 1 · entrega del 20 de diciembre de 2026

| Parte | Qué funciona |
| --- | --- |
| Portada y acceso | Landing, login conectado al servidor, registro y recuperar contraseña. Todos los formularios se validan en vivo. |
| Sesión | Las páginas privadas comprueban la sesión. Sin sesión llevan al login y, al entrar, se vuelve a la página que se pedía. |
| Inicio | Saludo, próxima partida, próximas partidas de todas tus campañas, invitaciones pendientes y «Tus mesas». |
| Campañas | Listado de las campañas en las que juegas, con filtros. Invitación de un GM que se acepta (entra en la lista) o se rechaza (desaparece). Unirse con el código de la mesa. Página de la campaña con resumen, grupo, próxima partida con asistencia y tu personaje, o un selector para asignar uno. «Salir de la campaña» con confirmación. |
| Partidas | Registro de partidas de la campaña ordenado por fecha. Página de cada partida: si está jugada, tu resumen y el del GM; si está por jugar, el botón «Jugar partida». |
| Modo partida | Hoja del personaje con vida, resistencia, modificadores e inventario, y un cuaderno de notas. «Guardar partida» la pasa a jugada y guarda tus notas como resumen. «Salir sin guardar» pide confirmación. |
| Personajes | Listado con filtros y búsqueda. Ficha completa. Crear y editar (la edición se abre con los datos actuales) con imagen. Borrar con la lista de campañas del personaje y la opción de deshabilitarlo: sigue en la lista, en gris, pero no puede jugar. |
| Resto de secciones | Calendario, Avisos, Buscador, Diario, Misiones, Recursos, Notas y Estadísticas muestran los estados vacíos de Figma. La Mesa del GM muestra una página «En construcción». |

Cada botón que envía algo al servidor muestra antes el JSON en un `alert`, como pide la rúbrica.

Las listas se actualizan solas cada 30 segundos mientras la pestaña está a la vista. Si alguien acepta una invitación o el GM programa una partida, se ve sin recargar.

### Próximos sprints

- **Sprint 2:** la Mesa del GM (crear campañas y partidas, dirigir, comunicados), subir retratos al servidor, buscador, calendario y diario.
- **Sprint 3:** despliegue, misiones y recursos revelados, estadísticas y logros.

---

## Tecnologías

| Capa | Herramienta |
| --- | --- |
| Cliente | HTML5, CSS3 (sin frameworks) y JavaScript (ES2020, sin librerías) |
| Servidor | PHP 8 con PDO |
| Base de datos | MySQL 8 / MariaDB 10 |
| Entorno local | XAMPP |
| Diseño | Figma y FigJam |
| Editores | Visual Studio Code y Google Antigravity |
| Versiones | Git y GitHub |

---

## Puesta en marcha

### Requisitos

- [XAMPP](https://www.apachefriends.org/) con PHP 8 o superior, o Apache, PHP y MySQL por separado.
- Un navegador actual (Chrome, Firefox, Edge o Safari).

### Pasos

1. **Clona el repositorio** dentro de `htdocs`:
   ```bash
   cd C:\xampp\htdocs
   git clone https://github.com/rotagtama/Emaki.git
   ```
2. **Arranca Apache y MySQL** en el panel de XAMPP.
3. **Crea la base de datos.** En phpMyAdmin → Importar, elige `Emaki_Web/database/emaki_db.sql`. Si prefieres la consola:
   ```bash
   mysql -u root < Emaki_Web/database/emaki_db.sql
   ```
   El script borra y vuelve a crear `emaki_db` con todas las tablas y los datos de prueba. Vuelve a importarlo cuando quieras empezar de cero.
4. **Credenciales (solo si las tuyas no son las de XAMPP).** Por defecto se usa `root` sin contraseña en `127.0.0.1:3306`. Si tu MySQL es distinto, crea `Emaki_Web/backend/config/conexion.local.php` (está en el `.gitignore`):
   ```php
   <?php
   return ['usuario' => 'emaki', 'clave' => 'secreto', 'puerto' => 3307];
   ```
5. **Comprueba el servidor** en <http://localhost/Emaki/Emaki_Web/backend/api/estado.php>. Tiene que contestar `"ok": true`.
6. **Abre la web** en <http://localhost/Emaki/Emaki_Web/frontend/index.html>.

> La web tiene que abrirse desde `http://localhost`, no con doble clic en el HTML. Con `file://` el navegador no envía la cookie de sesión y la API no responde.

---

## Usuarios y datos de prueba

Todos tienen la contraseña **`Emaki2026`**.

| Correo | En los datos de prueba |
| --- | --- |
| `robinson@correo.com` | Juega en «Las Cenizas de Kōya» (Aiko), «La Costa de Sal» (Tomás Vela) y «El Valle Dormido» (Brann, en pausa). Dirige «Bosque Hueco». Tiene a Nieve retirada y sin campaña, y **una invitación pendiente** a «El Faro de las Grullas». |
| `sara@correo.com` | GM de «Las Cenizas de Kōya». Juega en «Bosque Hueco» y «El Faro de las Grullas». |
| `breixo@correo.com` | GM de «La Costa de Sal» y co-GM de «Bosque Hueco». Juega en Kōya y en el Valle. |
| `hector@correo.com` | GM de «El Valle Dormido». Jugador. |
| `alba@correo.com` | GM de «El Faro de las Grullas». Tiene una invitación de Sara. |

Códigos de mesa para probar «Unirme»: `KOYA-4821`, `HUECO-7310`, `COSTA-2208`, `VALLE-5150` y `GRULLA-3907`.

### Recorrido para revisar la rúbrica con `robinson@correo.com`

1. **Mis partidas:** aceptar o rechazar «El Faro de las Grullas».
2. **Las Cenizas de Kōya:** ver el registro de partidas. La Partida 1 está jugada y tiene resumen; la Partida 2 está por jugar.
3. **Partida 2 → Jugar partida:** cambiar la vida, escribir notas y pulsar «Guardar partida». La partida pasa a jugada.
4. **Mis personajes:** crear, editar y borrar o deshabilitar un personaje.

---

## Cómo está organizado el código

```
Emaki_Web/
├── frontend/
│   ├── index.html                Portada (landing)
│   ├── html/                     Una página por pantalla de Figma
│   ├── css/
│   │   ├── emaki.css             Índice: importa el resto en orden (lo único que enlazan las páginas)
│   │   ├── base/                 Fuentes, tokens, reinicio, tipografía y maquetación
│   │   ├── componentes/          Botones, tarjetas, formularios, modales, estados vacíos, validación…
│   │   ├── paginas/              Estilos propios de cada pantalla
│   │   ├── responsive/           Tableta y móvil
│   │   └── ajustes/              Guía de estilo v1 (va al final y manda sobre lo anterior)
│   ├── js/
│   │   ├── nucleo/               Piezas que usan todas las páginas
│   │   │   ├── api.js            Única puerta al servidor (fetch, errores, 401 → login)
│   │   │   ├── sesion.js         Protege las páginas privadas y pinta el nombre del usuario
│   │   │   ├── dom.js            Plantillas <template>, rellenar datos, JSON en alert
│   │   │   ├── formato.js        Fechas, estados e iniciales en español
│   │   │   ├── estados.js        Estados vacíos (textos de Figma), cargando y error
│   │   │   ├── notificacion.js   Mensajes flotantes de confirmación
│   │   │   ├── sondeo.js         Actualización automática cada 30 s
│   │   │   └── validacion.js     Validación en vivo de todos los formularios
│   │   ├── componentes/          Piezas reutilizables con interfaz (diálogo de borrar personaje)
│   │   └── paginas/              Un archivo por página con datos
│   └── img/                      Iconos, mascotas, marca y adornos
├── backend/
│   ├── api/                      Endpoints: leen la petición, comprueban permisos y responden
│   ├── modelos/                  Consultas a la base de datos (sin HTTP)
│   ├── validadores/              Reglas de los formularios en el servidor
│   ├── helpers/                  Respuestas JSON, validación común y sesiones/roles
│   └── config/                   Conexión PDO
└── database/emaki_db.sql         Esquema completo y datos de prueba
```

**Cómo viaja un dato.** Una página (`js/paginas/campana.js`) pide `Api.get("campanas.php", { id })`. El endpoint `backend/api/campanas.php` comprueba la sesión y el rol en la campaña, y llama al modelo `backend/modelos/campanas.php`, que es el que habla con MySQL. La respuesta vuelve en JSON y la página la pinta con las `<template>` que hay en su HTML. Así el marcado sigue siendo el de Figma.

---

## API

Todas las respuestas tienen la misma forma:

```json
{ "ok": true, "mensaje": "Campaña cargada", "datos": { }, "errores": [] }
```

Los listados devuelven siempre `datos.elementos` y `datos.total`, haya elementos o no, para que el cliente decida si pinta la lista o el estado vacío. Todo lo que no sea `login` y `estado` necesita sesión: sin ella responde `401`.

| Método y ruta | Qué hace |
| --- | --- |
| `GET  api/estado.php` | Comprueba que el servidor llega a la base de datos |
| `GET  api/login.php` | ¿Hay sesión? Devuelve el usuario |
| `POST api/login.php` | Inicia sesión: `{ correo, contra }` |
| `POST api/logout.php` | Cierra la sesión |
| `GET  api/campanas.php` | Mis campañas como jugador (`?rol=gm`: las que dirijo) |
| `GET  api/campanas.php?id=N` | Información de una campaña (grupo, partidas, mi personaje…) |
| `POST api/campanas.php` | `accion`: `unirse` (`codigo_mesa`), `abandonar` (`campana_id`) o `asignar_personaje` (`campana_id`, `personaje_id`) |
| `GET  api/invitaciones.php` | Invitaciones pendientes |
| `POST api/invitaciones.php` | `{ invitacion_id, respuesta: "aceptar" \| "rechazar" }` |
| `GET  api/partidas.php?campana_id=N` | Partidas de una campaña, por fecha |
| `GET  api/partidas.php?id=N` | Información de una partida |
| `POST api/partidas.php` | `accion`: `asistencia` (`partida_id`, `asistencia`) o `guardar` (Modo partida → la partida pasa a jugada) |
| `GET  api/personajes.php` | Mis personajes |
| `GET  api/personajes.php?id=N` | Ficha completa |
| `POST api/personajes.php` | Crear personaje, o `accion`: `deshabilitar`, `habilitar` o `notas` |
| `PUT  api/personajes.php` | Editar personaje (`personaje_id` y los campos de la ficha) |
| `DELETE api/personajes.php?id=N` | Borrar personaje (sale de la lista y de su campaña) |

Códigos de error: `401` sin sesión, `403` sin permiso en esa campaña, `404` no existe, `409` conflicto (por ejemplo, ya tienes personaje en esa campaña), `422` datos no válidos (con la lista en `errores`).

**Roles.** `backend/helpers/sesiones.php` tiene `rol_en_campana()`, que devuelve `gm`, `co_gm`, `jugador` o `null`. Encima están `exigir_miembro()` y `exigir_gm()`. Cualquier endpoint nuevo que toque una campaña debe empezar por una de ellas.

---

## Guía para el equipo

### Añadir una página con datos

1. Copia el HTML de una página parecida y deja solo el marcado de Figma.
2. Mete las tarjetas que se repiten en un `<template id="tpl-…">` y marca los huecos con `data-campo="…"`.
3. Crea `js/paginas/tu-pagina.js` y añádelo al `<head>` después de los scripts de `nucleo/`.
4. En el script, el esquema es siempre el mismo:
   ```js
   Sesion.lista.then(async (usuario) => {
     if (!usuario) return;
     const datos = await Api.get("recurso.php");
     datos.total ? pintar(datos.elementos) : Estados.vacio(contenedor, "clave-del-estado");
   });
   ```

### Validar un formulario

Pon las reglas en el HTML y añade `data-validar` al `<form>`:

```html
<form data-validar novalidate>
  <label class="field"><span class="label">Nombre</span>
    <input name="nombre" required minlength="2" maxlength="80" data-msg-required="El nombre es obligatorio">
  </label>
</form>
```

`js/nucleo/validacion.js` valida al salir del campo, luego en cada tecla y otra vez al enviar. Pinta el error junto al campo y muestra el JSON. Reglas propias: `data-sin-pasado`, `data-despues-de`, `data-igual-a`, `data-no-mayor-que`, `data-texto-exacto`, `data-obligatorio-si`, `data-tipos` y `data-max-mb`. Si el formulario envía al servidor, usa `Validacion.formulario(form, { datos, alEnviar })`.

### Estados vacíos

Los textos de Figma están en `js/nucleo/estados.js`. En HTML basta con `<div data-estado-vacio="calendario"></div>`. Desde JavaScript se usa `Estados.vacio(contenedor, "mis-personajes")`.

### Estilos

No escribas en `emaki.css`: es solo el índice. Un componente nuevo va en `css/componentes/` y lo propio de una pantalla en `css/paginas/`. Después añade su `@import` en `emaki.css` respetando el orden. Usa los tokens de `css/base/tokens.css` (`--marca`, `--tinta`, `--space-4`…) y no colores sueltos.

---

## Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| `503 No se puede conectar con la base de datos` | MySQL no está arrancado, o tu usuario, contraseña o puerto no son los de XAMPP. Crea `conexion.local.php` (paso 4). Si XAMPP usa el puerto 3307, pon `'puerto' => 3307`. |
| La página vuelve una y otra vez al login | Estás abriendo el HTML con `file://` o desde otro puerto. Ábrelo desde `http://localhost/...`. |
| «El servidor ha respondido algo que no es JSON» | PHP ha soltado un aviso o un error. Mira `xampp/apache/logs/error.log`. |
| Los datos de prueba se han «gastado» (invitación ya aceptada, partida ya jugada…) | Vuelve a importar `emaki_db.sql`. |
| Error 404 en la API | La carpeta del repositorio no está dentro de `htdocs`, o la URL no coincide con la del paso 6. |

---

## Ramas y commits

| Rama | Para qué |
| --- | --- |
| `main` | Lo entregado al final de cada sprint (etiqueta `sprint-N`). |
| `dev` | Trabajo diario integrado. |
| `fixes` | Correcciones y funcionalidades pendientes del Sprint 1; se fusiona en `dev` y, al entregar, en `main`. |
| `feature/…` | Una rama por funcionalidad, que sale de `dev` y vuelve a `dev`. |

- Commits en español, en infinitivo, diciendo qué cambia: «Pintar el listado de campañas con datos del servidor».
- Nunca se suben credenciales: `conexion.local.php` está en el `.gitignore`.
- Antes de fusionar, recorre la página afectada con sesión iniciada y comprueba que la consola del navegador no tiene errores.
