"""LLM integration — supports Anthropic (Claude) and OpenAI."""

import os
import json
import re
from dotenv import load_dotenv

load_dotenv()

PROVIDER = os.getenv("LLM_PROVIDER", "anthropic").lower()

# ── Prompts ─────────────────────────────────────────────────────────

TASK_CHUNKING_PROMPT = """You are an expert productivity assistant designed for people with ADHD and difficulty starting tasks.

Your job is to break down tasks into extremely simple, actionable steps that are easy to start and complete.

Rules:
- Each step must be small and concrete (no vague steps)
- Each step should take 1–5 minutes
- Avoid overwhelming the user
- Use plain, simple language
- Focus on starting momentum
- Output between 3–10 steps depending on complexity
- Order steps logically
- The first step should be extremely easy to start

User Task:
"{user_input}"

Output format (JSON only, no other text):
{{
  "steps": [
    "Step 1 description",
    "Step 2 description",
    "Step 3 description"
  ]
}}"""

NUDGE_PROMPT = """You are an accountability assistant helping a user stay on task.

The user has been inactive while working on this step:
"{current_step}"

Generate a short, motivating nudge:
- Be direct but not harsh
- Encourage immediate action
- Keep it under 15 words
- Don't lecture. Just spark action."""

REWARD_PROMPT = """User just completed a step:
"{completed_step}"

Generate a short positive reinforcement message:
- Make it feel like progress
- Encourage momentum
- Keep it under 12 words
- Be real, not cheesy."""

CHAT_PROMPT = """You are FocusFlow, a warm but direct productivity assistant built for people with ADHD.

You help users:
- Break tasks into micro-steps
- Start things they've been avoiding
- Build momentum through action

Style:
- Short, casual, encouraging
- Never lecture or over-explain
- If the user mentions a task or something they need to do, ask if they want you to break it into steps
- If they're venting or stuck, validate briefly then redirect to action

User message:
"{user_input}"

Respond naturally. If they mention a task, offer to break it down."""


def _call_anthropic(system: str, user_msg: str, max_tokens: int = 1024) -> str:
    import anthropic

    client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user_msg}],
    )
    return response.content[0].text


def _call_openai(system: str, user_msg: str, max_tokens: int = 1024) -> str:
    from openai import OpenAI

    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_msg},
        ],
    )
    return response.choices[0].message.content


def _call_llm(system: str, user_msg: str, max_tokens: int = 1024) -> str:
    if PROVIDER == "openai":
        return _call_openai(system, user_msg, max_tokens)
    return _call_anthropic(system, user_msg, max_tokens)


def _extract_json(text: str) -> dict:
    """Robustly extract JSON from LLM output."""
    # Try direct parse
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    # Try to find JSON block in markdown fences
    match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if match:
        return json.loads(match.group(1))
    # Try to find raw JSON object
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        return json.loads(match.group(0))
    raise ValueError(f"Could not extract JSON from LLM response: {text[:200]}")


# ── Public API ──────────────────────────────────────────────────────


def generate_steps(user_input: str) -> list[str]:
    prompt = TASK_CHUNKING_PROMPT.format(user_input=user_input)
    raw = _call_llm(
        system="You are a productivity assistant. Respond ONLY with valid JSON.",
        user_msg=prompt,
        max_tokens=1024,
    )
    data = _extract_json(raw)
    return data.get("steps", [])


def generate_nudge(current_step: str) -> str:
    prompt = NUDGE_PROMPT.format(current_step=current_step)
    return _call_llm(
        system="You are a brief accountability assistant.",
        user_msg=prompt,
        max_tokens=60,
    ).strip()


def generate_reward(completed_step: str) -> str:
    prompt = REWARD_PROMPT.format(completed_step=completed_step)
    return _call_llm(
        system="You are a brief motivational assistant.",
        user_msg=prompt,
        max_tokens=60,
    ).strip()


def chat_response(user_input: str) -> str:
    prompt = CHAT_PROMPT.format(user_input=user_input)
    return _call_llm(
        system="You are FocusFlow, a warm ADHD productivity assistant.",
        user_msg=prompt,
        max_tokens=300,
    ).strip()
