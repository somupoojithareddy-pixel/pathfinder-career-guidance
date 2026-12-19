"""PathBot rule-based chatbot backed by SQLite knowledge base."""

from db import fetch_all_careers, fetch_chatbot_kb


def find_response(user_message: str) -> str:
    msg = (user_message or "").lower().strip()
    if not msg:
        return "Please type a career question and I'll be happy to help! 🎯"

    kb = fetch_chatbot_kb()
    best = None
    best_score = 0

    for entry in kb:
        score = 0
        for kw in entry["keywords"]:
            kw_low = kw.lower()
            if kw_low in msg:
                score += entry.get("priority", 5)
                if msg == kw_low:
                    score += 5
        if score > best_score:
            best_score = score
            best = entry

    if best and best_score > 0:
        return best["response"]

    for career in fetch_all_careers():
        if career["name"].lower() in msg or career["id"].lower() in msg.split():
            skills = ", ".join(career.get("skills", []))
            return (
                f"**{career['icon']} {career['name']}**\n\n"
                f"{career['description']}\n\n"
                f"**Field:** {career['field']}\n"
                f"**Duration:** {career['duration']}\n"
                f"**Salary:** {career['salary']}\n"
                f"**Growth:** {career['growth']}\n"
                f"**Skills:** {skills}"
            )

    return (
        "I'm not sure about that. I can help with:\n"
        "• Careers after 10th / 12th / B.Tech\n"
        "• JEE, NEET, CAT, GATE, CLAT, GRE prep\n"
        "• College recommendations\n"
        "• Course & skill suggestions\n\n"
        "Try rephrasing, or use the **PathFinder Quiz**! 🎯"
    )
