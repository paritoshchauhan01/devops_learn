from flask import Flask, jsonify, request
from flask_cors import CORS
from models import db, Task
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)
CORS(app)

app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db.init_app(app)

with app.app_context():
    db.create_all()   # auto-create tables on startup

# ── Routes ──────────────────────────────────────────

@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})

@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    status   = request.args.get("status")
    priority = request.args.get("priority")
    query    = Task.query
    if status:
        query = query.filter_by(status=status)
    if priority:
        query = query.filter_by(priority=priority)
    tasks = query.order_by(Task.created_at.desc()).all()
    return jsonify([t.to_dict() for t in tasks])

@app.route("/api/tasks", methods=["POST"])
def create_task():
    data = request.get_json()
    if not data or not data.get("title"):
        return jsonify({"error": "Title is required"}), 400
    task = Task(
        title       = data["title"],
        description = data.get("description", ""),
        status      = data.get("status", "todo"),
        priority    = data.get("priority", "medium"),
    )
    db.session.add(task)
    db.session.commit()
    return jsonify(task.to_dict()), 201

@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    task = Task.query.get_or_404(task_id)
    data = request.get_json()
    for field in ["title", "description", "status", "priority"]:
        if field in data:
            setattr(task, field, data[field])
    db.session.commit()
    return jsonify(task.to_dict())

@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    task = Task.query.get_or_404(task_id)
    db.session.delete(task)
    db.session.commit()
    return jsonify({"message": "Task deleted"})

@app.route("/api/stats")
def stats():
    return jsonify({
        "total":       Task.query.count(),
        "todo":        Task.query.filter_by(status="todo").count(),
        "in_progress": Task.query.filter_by(status="in_progress").count(),
        "done":        Task.query.filter_by(status="done").count(),
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)