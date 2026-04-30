from datetime import datetime, timezone
from pathlib import Path
import sqlite3

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash


DB_PATH = Path(__file__).with_name("todo.db")

app = Flask(__name__)
CORS(app)


def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def json_body():
    return request.get_json(silent=True) or {}


def error(message, status=400):
    return jsonify({"error": message}), status


def row_to_user(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"]}


def row_to_todo(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "completed": bool(row["completed"]),
        "created_at": row["created_at"],
    }


def init_db():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.commit()


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.post("/api/register")
def register():
    data = json_body()
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not name or not email or not password:
        return error("اكتب الاسم والإيميل وكلمة السر.")

    if "@" not in email or "." not in email:
        return error("اكتب إيميل صحيح.")

    if len(password) < 6:
        return error("كلمة السر لازم تكون 6 حروف على الأقل.")

    with get_db() as conn:
        try:
            cursor = conn.execute(
                """
                INSERT INTO users (name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (name, email, generate_password_hash(password), now_iso()),
            )
            conn.commit()
        except sqlite3.IntegrityError:
            return error("الإيميل ده متسجل قبل كده.", 409)

        user = conn.execute(
            "SELECT id, name, email FROM users WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()

    return jsonify({"message": "تم إنشاء الحساب.", "user": row_to_user(user)}), 201


@app.post("/api/login")
def login():
    data = json_body()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not email or not password:
        return error("اكتب الإيميل وكلمة السر.")

    with get_db() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if user is None or not check_password_hash(user["password_hash"], password):
        return error("الإيميل أو كلمة السر غير صحيحة.", 401)

    return jsonify({"message": "تم تسجيل الدخول.", "user": row_to_user(user)})


@app.get("/api/todos")
def list_todos():
    user_id = request.args.get("user_id", type=int)
    if user_id is None:
        return error("user_id مطلوب.")

    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, title, completed, created_at
            FROM todos
            WHERE user_id = ?
            ORDER BY completed ASC, id DESC
            """,
            (user_id,),
        ).fetchall()

    return jsonify({"todos": [row_to_todo(row) for row in rows]})


@app.post("/api/todos")
def create_todo():
    data = json_body()
    user_id = data.get("user_id")
    title = str(data.get("title", "")).strip()

    if not user_id:
        return error("user_id مطلوب.")

    if not title:
        return error("اكتب المهمة أولا.")

    with get_db() as conn:
        user = conn.execute("SELECT id FROM users WHERE id = ?", (user_id,)).fetchone()
        if user is None:
            return error("المستخدم غير موجود.", 404)

        cursor = conn.execute(
            """
            INSERT INTO todos (user_id, title, completed, created_at)
            VALUES (?, ?, 0, ?)
            """,
            (user_id, title, now_iso()),
        )
        conn.commit()
        todo = conn.execute(
            "SELECT id, title, completed, created_at FROM todos WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()

    return jsonify({"todo": row_to_todo(todo)}), 201


@app.patch("/api/todos/<int:todo_id>")
def update_todo(todo_id):
    data = json_body()
    user_id = data.get("user_id")
    completed = 1 if data.get("completed") else 0

    if not user_id:
        return error("user_id مطلوب.")

    with get_db() as conn:
        conn.execute(
            "UPDATE todos SET completed = ? WHERE id = ? AND user_id = ?",
            (completed, todo_id, user_id),
        )
        conn.commit()
        todo = conn.execute(
            """
            SELECT id, title, completed, created_at
            FROM todos
            WHERE id = ? AND user_id = ?
            """,
            (todo_id, user_id),
        ).fetchone()

    if todo is None:
        return error("المهمة غير موجودة.", 404)

    return jsonify({"todo": row_to_todo(todo)})


@app.delete("/api/todos/<int:todo_id>")
def delete_todo(todo_id):
    user_id = request.args.get("user_id", type=int)
    if user_id is None:
        return error("user_id مطلوب.")

    with get_db() as conn:
        cursor = conn.execute(
            "DELETE FROM todos WHERE id = ? AND user_id = ?",
            (todo_id, user_id),
        )
        conn.commit()

    if cursor.rowcount == 0:
        return error("المهمة غير موجودة.", 404)

    return jsonify({"message": "تم حذف المهمة."})


init_db()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
