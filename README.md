# Emaki 絵巻

Web gestora de partidas de rol de mesa para Game Masters y jugadores. Proyecto integrador de Robinson Tamayo, Sara Cardeña y Breixo García.

## Estructura

```
Emaki_Web/
├── frontend/          Cliente: HTML, CSS y JavaScript sin frameworks
│   ├── index.html     Portada (landing page)
│   ├── html/          Resto de páginas
│   ├── css/emaki.css  Estilos y tokens del sistema de diseño
│   ├── js/            Validación (validacion.js) y lógica de cada página
│   └── img/           Iconos, mascotas, logos y adornos
├── backend/           Servidor: PHP que responde en JSON
│   ├── api/           Endpoints (login, logout, estado, personajes)
│   ├── config/        Conexión PDO (conexion.php)
│   └── helpers/       Respuestas JSON y sesiones
└── database/
    └── emaki_db.sql   Creación de la base de datos y datos de prueba
Documentacion/Memoria/ Memoria del proyecto
```

## Puesta en marcha (XAMPP)

1. Copia la carpeta del repositorio dentro de `htdocs`, por ejemplo `C:\xampp\htdocs\Emaki`.
2. Arranca **Apache** y **MySQL** desde el panel de XAMPP.
3. En phpMyAdmin, importa `Emaki_Web/database/emaki_db.sql`. Crea la base de datos `emaki_db` con todas las tablas y los datos de prueba.
4. Si tu MySQL no usa el usuario `root` sin contraseña, crea `Emaki_Web/backend/config/conexion.local.php` con tus credenciales (está en el `.gitignore`).
5. Abre <http://localhost/Emaki/Emaki_Web/frontend/index.html>.

## Usuarios de prueba

Todos tienen la contraseña `Emaki2026`.

| Correo | Papel en los datos de prueba |
| --- | --- |
| robinson@correo.com | GM de «Bosque Hueco» y jugador en «Las Cenizas de Kōya» y «La Costa de Sal» |
| sara@correo.com | GM de «Las Cenizas de Kōya» y jugadora en «Bosque Hueco» |
| breixo@correo.com | GM de «La Costa de Sal», co-GM de «Bosque Hueco» y jugador en «Las Cenizas de Kōya» |
| hector@correo.com, alba@correo.com | Jugadores |

El rol no depende de la cuenta sino de cada campaña: la misma persona puede dirigir una y jugar en otras. El login no distingue roles; cada endpoint comprueba el papel del usuario en la campaña con `exigir_miembro()` y `exigir_gm()` (`backend/helpers/sesiones.php`).

## API

Todas las respuestas tienen la forma `{ "ok": true|false, "mensaje": "…", "datos": …, "errores": [] }`.

| Método y ruta | Qué hace |
| --- | --- |
| `POST backend/api/login.php` | Inicia sesión con `{ "correo", "contra" }` |
| `GET backend/api/login.php` | Dice si hay sesión y de quién |
| `POST backend/api/logout.php` | Cierra la sesión |
| `GET backend/api/estado.php` | Comprueba que el servidor y la base de datos responden |
| `POST backend/api/personajes.php` | Crea un personaje (requiere sesión) |

## Ramas y commits

- `main`: versiones entregadas al final de cada sprint (con etiqueta `sprint-N`).
- `dev`: trabajo diario; cada funcionalidad en su rama y se fusiona en `dev`.
- Commits en español, en infinitivo y con lo que cambia: «Validar en vivo el formulario de login».
