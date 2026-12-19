
import json
import os
import urllib.request
import urllib.error
from datetime import datetime, timezone, timedelta

WEBSITE_URL = "https://jurukai.com/"
API_URL = "https://jurukai.go.altare.global/api/status"

HISTORY_DIR = "status"
HISTORY_FILE = os.path.join(HISTORY_DIR, "history.json")

TIMEOUT = 15
RETENTION_DAYS = 30


def now_utc():
    return datetime.now(timezone.utc)


def timestamp(value):
    return value.isoformat().replace("+00:00", "Z")


def check_website():
    try:
        request = urllib.request.Request(
            WEBSITE_URL,
            headers={"User-Agent": "Jurukai-Status-Monitor"}
        )
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            return 200 <= response.status < 400
    except Exception:
        return False


def check_api():
    try:
        request = urllib.request.Request(
            API_URL,
            headers={"User-Agent": "Jurukai-Status-Monitor"}
        )
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            if response.status != 200:
                return False, None

            data = json.loads(response.read().decode("utf-8"))
            return True, data

    except Exception:
        return False, None


def load_history():
    os.makedirs(HISTORY_DIR, exist_ok=True)

    if not os.path.exists(HISTORY_FILE):
        return {"checks": [], "incidents": []}

    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as file:
            history = json.load(file)

        if not isinstance(history, dict):
            raise ValueError("Invalid history format")

        history.setdefault("checks", [])
        history.setdefault("incidents", [])
        return history

    except (json.JSONDecodeError, OSError, ValueError):
        print("History file could not be read. Starting a new history.")
        return {"checks": [], "incidents": []}


def record_incident(history, component, is_online, checked_at):
    incidents = history["incidents"]

    open_incident = next(
        (
            incident for incident in reversed(incidents)
            if incident["component"] == component
            and incident.get("resolved_at") is None
        ),
        None
    )

    if not is_online and open_incident is None:
        incidents.append({
            "component": component,
            "started_at": checked_at,
            "resolved_at": None
        })

    elif is_online and open_incident is not None:
        open_incident["resolved_at"] = checked_at


def main():
    history = load_history()
    checked_at = timestamp(now_utc())

    website_online = check_website()
    api_online, api_data = check_api()

    bot_online = bool(
        api_online
        and isinstance(api_data, dict)
        and api_data.get("status") == "online"
        and api_data.get("bot_ready") is True
    )

    current_check = {
        "timestamp": checked_at,
        "website": website_online,
        "api": api_online,
        "bot": bot_online
    }

    history["checks"].append(current_check)

    record_incident(history, "website", website_online, checked_at)
    record_incident(history, "api", api_online, checked_at)
    record_incident(history, "bot", bot_online, checked_at)

    cutoff = now_utc() - timedelta(days=RETENTION_DAYS)

    retained_checks = []
    for check in history["checks"]:
        try:
            check_time = datetime.fromisoformat(
                check["timestamp"].replace("Z", "+00:00")
            )
            if check_time >= cutoff:
                retained_checks.append(check)
        except (ValueError, KeyError, TypeError):
            continue

    history["checks"] = retained_checks

    with open(HISTORY_FILE, "w", encoding="utf-8") as file:
        json.dump(history, file, indent=2)
        file.write("\n")

    print("Jurukai monitoring check completed.")
    print(f"Website: {'ONLINE' if website_online else 'DOWN'}")
    print(f"API: {'ONLINE' if api_online else 'DOWN'}")
    print(f"Bot: {'ONLINE' if bot_online else 'DOWN'}")
    print(f"Saved history to {HISTORY_FILE}")


if __name__ == "__main__":
    main()
