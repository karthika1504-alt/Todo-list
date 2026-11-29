from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)


# DATABASE CONNECTION FUNCTION
def get_db_connection():
    try:
        conn = mysql.connector.connect(
            host=os.getenv("DB_HOST"),
            user=os.getenv("DB_USER"),
            password=os.getenv("DB_PASSWORD"),
            database=os.getenv("DB_NAME"),
            port=int(os.getenv("DB_PORT", "3306"))
        )

        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                status ENUM('Pending', 'Completed') DEFAULT 'Pending'
            )
        """)
        conn.commit()
        cursor.close()

        return conn

    except mysql.connector.Error as error:
        print("Database Connection Error:", error)
        raise


# HOME API
@app.route("/")
def home():
    return jsonify({
        "message": "TaskFlow Backend is Running!"
    })


# 1. CREATE TASK
@app.route("/api/tasks", methods=["POST"])
def add_task():
    data = request.get_json(silent=True) or {}

    title = data.get("title")
    description = data.get("description", "")

    if not title or not title.strip():
        return jsonify({"error": "Task title is required"}), 400

    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute(
            "INSERT INTO tasks (title, description) VALUES (%s, %s)",
            (title.strip(), description)
        )

        conn.commit()

        return jsonify({
            "message": "Task added successfully!",
            "task_id": cursor.lastrowid
        }), 201

    except mysql.connector.Error as error:
        if conn:
            conn.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# 2. READ ALL TASKS / FILTER
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    status = request.args.get("status")

    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if status:
            cursor.execute(
                "SELECT * FROM tasks WHERE status = %s ORDER BY id DESC",
                (status,)
            )
        else:
            cursor.execute(
                "SELECT * FROM tasks ORDER BY id DESC"
            )

        tasks = cursor.fetchall()

        return jsonify(tasks), 200

    except mysql.connector.Error as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# 3. UPDATE TASK / COMPLETE / UNDO
@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(silent=True) or {}

    title = data.get("title")
    description = data.get("description", "")
    status = data.get("status", "Pending")

    if not title or not title.strip():
        return jsonify({"error": "Task title is required"}), 400

    if status not in ["Pending", "Completed"]:
        return jsonify({"error": "Invalid task status"}), 400

    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute(
            """
            UPDATE tasks
            SET title = %s,
                description = %s,
                status = %s
            WHERE id = %s
            """,
            (title.strip(), description, status, task_id)
        )

        affected = cursor.rowcount

        if affected == 0:
            cursor.execute(
                "SELECT id FROM tasks WHERE id = %s",
                (task_id,)
            )

            if not cursor.fetchone():
                return jsonify({"error": "Task not found"}), 404

        conn.commit()

        return jsonify({
            "message": "Task updated successfully!"
        }), 200

    except mysql.connector.Error as error:
        if conn:
            conn.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# 4. DELETE TASK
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

        affected = cursor.rowcount

        conn.commit()

        if affected == 0:
            return jsonify({"error": "Task not found"}), 404

        return jsonify({
            "message": "Task deleted successfully!"
        }), 200

    except mysql.connector.Error as error:
        if conn:
            conn.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# RUN FLASK SERVER
if __name__ == "__main__":
    app.run(debug=True, port=5000)
