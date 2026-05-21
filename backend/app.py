"""FocusFlow Flask API."""

from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import date, datetime

from database import get_db, init_db
from llm import generate_steps, generate_nudge, generate_reward, chat_response

app = Flask(__name__)
CORS(app)

POINTS_PER_STEP = 5


# ── Helpers ─────────────────────────────────────────────────────────


def _current_step(task_id: int):
    """Return the next incomplete, non-skipped step for a task."""
    db = get_db()
    step = db.execute(
        "SELECT * FROM steps WHERE task_id = ? AND completed = 0 AND skipped = 0 ORDER BY step_order LIMIT 1",
        (task_id,),
    ).fetchone()
    db.close()
    return step


def _active_task(user_id: int = 1):
    """Return the most recent active task."""
    db = get_db()
    task = db.execute(
        "SELECT * FROM tasks WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
        (user_id,),
    ).fetchone()
    db.close()
    return task


# ── Routes ──────────────────────────────────────────────────────────


@app.route("/api/task", methods=["POST"])
def create_task():
    """Accept a task, break it into steps via LLM, store everything."""
    data = request.json
    user_input = data.get("task", "").strip()
    if not user_input:
        return jsonify({"error": "task is required"}), 400

    # Generate steps via LLM
    steps = generate_steps(user_input)
    if not steps:
        return jsonify({"error": "Failed to generate steps"}), 500

    db = get_db()

    # Mark any prior active tasks as archived
    db.execute(
        "UPDATE tasks SET status = 'archived' WHERE user_id = 1 AND status = 'active'"
    )

    # Create task
    cur = db.execute(
        "INSERT INTO tasks (user_id, original_input, status) VALUES (1, ?, 'active')",
        (user_input,),
    )
    task_id = cur.lastrowid

    # Insert steps
    for i, step_text in enumerate(steps):
        db.execute(
            "INSERT INTO steps (task_id, step_text, step_order) VALUES (?, ?, ?)",
            (task_id, step_text, i + 1),
        )

    # Save chat messages
    db.execute(
        "INSERT INTO chat_messages (user_id, role, content) VALUES (1, 'user', ?)",
        (user_input,),
    )
    ai_msg = f"Got it! I broke that into {len(steps)} steps. Let's start with the first one."
    db.execute(
        "INSERT INTO chat_messages (user_id, role, content) VALUES (1, 'assistant', ?)",
        (ai_msg,),
    )

    db.commit()
    db.close()

    first_step = steps[0] if steps else None
    return jsonify(
        {
            "task_id": task_id,
            "steps": steps,
            "total_steps": len(steps),
            "current_step": first_step,
            "current_step_number": 1,
            "message": ai_msg,
        }
    )


@app.route("/api/complete-step", methods=["POST"])
def complete_step():
    """Mark current step as done, award points, return reward + next step."""
    task = _active_task()
    if not task:
        return jsonify({"error": "No active task"}), 404

    step = _current_step(task["id"])
    if not step:
        return jsonify({"error": "No pending steps", "task_complete": True}), 200

    db = get_db()

    # Mark complete
    db.execute(
        "UPDATE steps SET completed = 1, completed_at = ? WHERE id = ?",
        (datetime.utcnow().isoformat(), step["id"]),
    )

    # Award points & update streak
    today = date.today().isoformat()
    user = db.execute("SELECT * FROM users WHERE id = 1").fetchone()
    new_streak = (user["streak"] + 1) if user["last_active"] == today else 1
    db.execute(
        "UPDATE users SET points = points + ?, streak = ?, last_active = ? WHERE id = 1",
        (POINTS_PER_STEP, new_streak, today),
    )

    db.commit()

    # Generate reward message
    reward_msg = generate_reward(step["step_text"])

    # Get next step
    next_step = _current_step(task["id"])

    # Count progress
    total = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE task_id = ?", (task["id"],)
    ).fetchone()["c"]
    completed = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE task_id = ? AND completed = 1",
        (task["id"],),
    ).fetchone()["c"]

    updated_user = db.execute("SELECT * FROM users WHERE id = 1").fetchone()
    db.close()

    task_complete = next_step is None

    # If task is fully complete, mark it
    if task_complete:
        db2 = get_db()
        db2.execute(
            "UPDATE tasks SET status = 'completed' WHERE id = ?", (task["id"],)
        )
        db2.commit()
        db2.close()

    return jsonify(
        {
            "reward_message": reward_msg,
            "points_earned": POINTS_PER_STEP,
            "total_points": updated_user["points"],
            "streak": updated_user["streak"],
            "task_complete": task_complete,
            "next_step": dict(next_step) if next_step else None,
            "progress": {"completed": completed, "total": total},
        }
    )


@app.route("/api/skip-step", methods=["POST"])
def skip_step():
    """Skip current step, move to next."""
    task = _active_task()
    if not task:
        return jsonify({"error": "No active task"}), 404

    step = _current_step(task["id"])
    if not step:
        return jsonify({"error": "No pending steps"}), 200

    db = get_db()
    db.execute("UPDATE steps SET skipped = 1 WHERE id = ?", (step["id"],))
    db.commit()

    next_step = _current_step(task["id"])
    total = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE task_id = ?", (task["id"],)
    ).fetchone()["c"]
    completed = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE task_id = ? AND (completed = 1 OR skipped = 1)",
        (task["id"],),
    ).fetchone()["c"]
    db.close()

    task_complete = next_step is None
    if task_complete:
        db2 = get_db()
        db2.execute(
            "UPDATE tasks SET status = 'completed' WHERE id = ?", (task["id"],)
        )
        db2.commit()
        db2.close()

    return jsonify(
        {
            "skipped": step["step_text"],
            "task_complete": task_complete,
            "next_step": dict(next_step) if next_step else None,
            "progress": {"completed": completed, "total": total},
        }
    )


@app.route("/api/current-step", methods=["GET"])
def get_current_step():
    """Return the current active step + progress."""
    task = _active_task()
    if not task:
        return jsonify({"active": False}), 200

    db = get_db()
    step = _current_step(task["id"])

    total = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE task_id = ?", (task["id"],)
    ).fetchone()["c"]
    completed_count = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE task_id = ? AND completed = 1",
        (task["id"],),
    ).fetchone()["c"]

    all_steps = db.execute(
        "SELECT * FROM steps WHERE task_id = ? ORDER BY step_order", (task["id"],)
    ).fetchall()
    db.close()

    return jsonify(
        {
            "active": True,
            "task": dict(task),
            "current_step": dict(step) if step else None,
            "all_steps": [dict(s) for s in all_steps],
            "progress": {"completed": completed_count, "total": total},
        }
    )


@app.route("/api/stats", methods=["GET"])
def get_stats():
    """Return user stats + today's progress."""
    db = get_db()
    user = db.execute("SELECT * FROM users WHERE id = 1").fetchone()
    today = date.today().isoformat()

    today_completed = db.execute(
        "SELECT COUNT(*) as c FROM steps WHERE completed = 1 AND DATE(completed_at) = ?",
        (today,),
    ).fetchone()["c"]

    total_tasks = db.execute(
        "SELECT COUNT(*) as c FROM tasks WHERE user_id = 1 AND status = 'completed'"
    ).fetchone()["c"]

    db.close()

    return jsonify(
        {
            "points": user["points"],
            "streak": user["streak"],
            "steps_completed_today": today_completed,
            "tasks_completed": total_tasks,
        }
    )


@app.route("/api/nudge", methods=["GET"])
def get_nudge():
    """Generate a nudge for the current step."""
    task = _active_task()
    if not task:
        return jsonify({"nudge": "Ready to start something? Type a task!"}), 200

    step = _current_step(task["id"])
    if not step:
        return jsonify({"nudge": "All steps done! Nice work."}), 200

    nudge = generate_nudge(step["step_text"])
    return jsonify({"nudge": nudge, "step": step["step_text"]})


@app.route("/api/chat", methods=["POST"])
def chat():
    """General chat — for when user isn't submitting a specific task."""
    data = request.json
    message = data.get("message", "").strip()
    if not message:
        return jsonify({"error": "message is required"}), 400

    db = get_db()
    db.execute(
        "INSERT INTO chat_messages (user_id, role, content) VALUES (1, 'user', ?)",
        (message,),
    )

    reply = chat_response(message)

    db.execute(
        "INSERT INTO chat_messages (user_id, role, content) VALUES (1, 'assistant', ?)",
        (reply,),
    )
    db.commit()
    db.close()

    return jsonify({"reply": reply})


@app.route("/api/chat-history", methods=["GET"])
def chat_history():
    """Return recent chat history."""
    db = get_db()
    messages = db.execute(
        "SELECT role, content, created_at FROM chat_messages WHERE user_id = 1 ORDER BY created_at DESC LIMIT 50"
    ).fetchall()
    db.close()
    return jsonify({"messages": [dict(m) for m in reversed(messages)]})


@app.route("/api/daily-reset", methods=["POST"])
def daily_reset():
    """Morning prompt — ask for top 3 priorities."""
    return jsonify(
        {
            "prompt": "Good morning! What are your top 3 priorities today?",
            "type": "morning",
        }
    )


# ── Boot ────────────────────────────────────────────────────────────

if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
