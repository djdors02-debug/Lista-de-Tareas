from datetime import datetime

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

tasks = []
next_id = 1
VALID_PRIORITIES = {"low", "medium", "high", "critical"}


def now_iso():
    return datetime.now().isoformat(timespec="seconds")


def normalize_due_date(raw_date):
    if raw_date is None:
        return None

    value = str(raw_date).strip()
    if not value:
        return None

    try:
        datetime.strptime(value, "%Y-%m-%d")
        return value
    except ValueError:
        return None


def find_task(task_id):
    for task in tasks:
        if task["id"] == task_id:
            return task
    return None


@app.after_request
def add_cors_headers(response):
    if request.path.startswith("/api/"):
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/tasks")
def get_tasks():
    ordered = sorted(tasks, key=lambda item: item["id"], reverse=True)
    return jsonify(ordered), 200


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "flask"}), 200


@app.post("/api/tasks")
def add_task():
    global next_id

    data = request.get_json(silent=True) or {}
    title = str(data.get("title") or "").strip()
    description = str(data.get("description") or "").strip()
    priority = str(data.get("priority") or "medium").strip().lower()
    category = str(data.get("category") or "General").strip()
    due_date = normalize_due_date(data.get("due_date"))
    completed = bool(data.get("completed", False))

    if not title:
        return jsonify({"error": "El campo titulo es obligatorio."}), 400

    if priority not in VALID_PRIORITIES:
        return jsonify({"error": "Prioridad invalida."}), 400

    if data.get("due_date") and due_date is None:
        return jsonify({"error": "Fecha limite invalida. Usa formato YYYY-MM-DD."}), 400

    timestamp = now_iso()
    task = {
        "id": next_id,
        "title": title,
        "description": description,
        "priority": priority,
        "category": category or "General",
        "due_date": due_date,
        "completed": completed,
        "created_at": timestamp,
        "updated_at": timestamp,
    }
    tasks.append(task)
    next_id += 1

    return jsonify(task), 201


@app.patch("/api/tasks/<int:task_id>")
def update_task(task_id):
    task = find_task(task_id)
    if not task:
        return jsonify({"error": "Tarea no encontrada."}), 404

    data = request.get_json(silent=True) or {}
    if not data:
        return jsonify({"error": "No hay datos para actualizar."}), 400

    if "title" in data:
        title = str(data.get("title") or "").strip()
        if not title:
            return jsonify({"error": "El titulo no puede estar vacio."}), 400
        task["title"] = title

    if "description" in data:
        task["description"] = str(data.get("description") or "").strip()

    if "priority" in data:
        priority = str(data.get("priority") or "").strip().lower()
        if priority not in VALID_PRIORITIES:
            return jsonify({"error": "Prioridad invalida."}), 400
        task["priority"] = priority

    if "category" in data:
        category = str(data.get("category") or "").strip()
        task["category"] = category or "General"

    if "due_date" in data:
        due_date = normalize_due_date(data.get("due_date"))
        if data.get("due_date") and due_date is None:
            return jsonify({"error": "Fecha limite invalida. Usa formato YYYY-MM-DD."}), 400
        task["due_date"] = due_date

    if "completed" in data:
        task["completed"] = bool(data.get("completed"))

    task["updated_at"] = now_iso()
    return jsonify(task), 200


@app.delete("/api/tasks/completed")
def delete_completed_tasks():
    global tasks

    before = len(tasks)
    tasks = [task for task in tasks if not task["completed"]]
    deleted = before - len(tasks)
    return jsonify({"deleted": deleted, "remaining": len(tasks)}), 200


@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    for index, task in enumerate(tasks):
        if task["id"] == task_id:
            deleted = tasks.pop(index)
            return jsonify(deleted), 200

    return jsonify({"error": "Tarea no encontrada."}), 404


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
