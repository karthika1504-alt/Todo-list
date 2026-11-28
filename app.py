
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv(override=True)
print("DB PASSWORD LOADED:", bool(os.getenv("DB_PASSWORD")))

app = Flask(__name__)
CORS(app)

# Database Connection
# Database Connection
def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )

# HOMEp
@app.route("/")
def home():
    return jsonify({"message": "TaskFlow Backend is Running!"})


# READ - Get All Tasks
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    conn = None
    cursor = None

    try:
        status = request.args.get("status")

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if status:
            cursor.execute(
                "SELECT * FROM tasks WHERE LOWER(status) = LOWER(%s) ORDER BY id DESC",
                (status,)
            )
        else:
            cursor.execute("SELECT * FROM tasks ORDER BY id DESC")

        tasks = cursor.fetchall()

        return jsonify(tasks), 200

    except mysql.connector.Error as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# CREATE - Add Task
@app.route("/api/tasks", methods=["POST"])
def add_task():
    data = request.get_json(silent=True) or {}

    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()

    if not title:
        return jsonify({"error": "Title is required"}), 400

    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute(
            """
            INSERT INTO tasks (title, description, status)
            VALUES (%s, %s, %s)
            """,
            (title, description, "Pending")
        )

        conn.commit()
        task_id = cursor.lastrowid

        return jsonify({
            "message": "Task added successfully",
            "task_id": task_id
        }), 201

    except mysql.connector.Error as e:
        if conn:
            conn.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# UPDATE - Edit / Complete / Undo
@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(silent=True) or {}

    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # Check whether task exists
        cursor.execute(
            "SELECT id FROM tasks WHERE id = %s",
            (task_id,)
        )

        if cursor.fetchone() is None:
            return jsonify({"error": "Task not found"}), 404

        # Update only supplied fields
        updates = []
        values = []

        if "title" in data:
            title = (data.get("title") or "").strip()

            if not title:
                return jsonify({"error": "Title is required"}), 400

            updates.append("title = %s")
            values.append(title)

        if "description" in data:
            description = data.get("description") or ""
            updates.append("description = %s")
            values.append(description)

        if "status" in data:
            status = data.get("status")

            if status not in ["Pending", "Completed"]:
                return jsonify({"error": "Invalid status"}), 400

            updates.append("status = %s")
            values.append(status)

        if not updates:
            return jsonify({"error": "No changes provided"}), 400

        values.append(task_id)

        query = (
            "UPDATE tasks SET "
            + ", ".join(updates)
            + " WHERE id = %s"
        )

        cursor.execute(query, tuple(values))
        conn.commit()

        return jsonify({
            "message": "Task updated successfully"
        }), 200

    except mysql.connector.Error as e:
        if conn:
            conn.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# DELETE - Delete Task
@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute(
            "DELETE FROM tasks WHERE id = %s",
            (task_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({"error": "Task not found"}), 404

        conn.commit()

        return jsonify({
            "message": "Task deleted successfully"
        }), 200

    except mysql.connector.Error as e:
        if conn:
            conn.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


if __name__ == "__main__":
    app.run(debug=True)
