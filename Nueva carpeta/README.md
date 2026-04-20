# TaskBoard Prestige (Flask + Fetch)

Sistema web de gestion de tareas con interfaz premium y funciones avanzadas.

## Requisitos
- Python 3.10 o superior
- pip

## Ejecucion
1. `python -m venv .venv`
2. `.venv\Scripts\Activate.ps1`
3. `pip install -r requirements.txt`
4. `python app.py`
5. Abrir `http://127.0.0.1:5000`

## Conexion Flask (frontend + backend)
- Si abres el proyecto desde otro puerto (por ejemplo Live Server `:5500`) o como archivo local, el frontend apunta automaticamente a `http://127.0.0.1:5000`.
- Endpoint de prueba de conexion: `GET /api/health`.
- Si ves error de conexion, verifica que Flask este corriendo en el puerto `5000`.

## Estructura
- `app.py`: backend Flask y API REST.
- `templates/index.html`: vista principal usada por Flask.
- `index.html`: copia del documento index en raiz.
- `static/styles.css`: estilo prestigioso premium.
- `static/script.js`: logica frontend y consumo `fetch()`.

## Funciones premium
- Creacion de tareas con:
  - titulo
  - descripcion
  - prioridad (`critical`, `high`, `medium`, `low`)
  - categoria
  - fecha limite
- Cambio de estado pendiente/completada.
- Eliminacion individual y limpieza masiva de completadas.
- Busqueda por texto (titulo, descripcion, categoria).
- Filtros por estado y prioridad.
- Orden por nuevas, antiguas, fecha limite o prioridad.
- Dashboard de metricas:
  - total
  - pendientes
  - completadas
  - vencidas
  - alta prioridad
- Exportacion de tareas a archivo JSON.

## Endpoints
- `GET /api/tasks`: lista de tareas (ordenadas por mas nuevas).
- `POST /api/tasks`: crea tarea.
- `PATCH /api/tasks/<id>`: actualiza campos de tarea.
- `DELETE /api/tasks/<id>`: elimina tarea.
- `DELETE /api/tasks/completed`: elimina todas las completadas.

## Nota tecnica
- Almacenamiento en memoria (sin base de datos).
- Las tareas se reinician al apagar/reiniciar el servidor.
