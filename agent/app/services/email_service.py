"""Email delivery with SMTP or dev outbox fallback."""

from __future__ import annotations

import json
import smtplib
from datetime import datetime
from email.mime.application import MIMEApplication
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any

from app.config import OUTBOX_DIR, settings


def _save_to_outbox(
    to_email: str,
    subject: str,
    body: str,
    pdf_path: str,
    cc: str | None = None,
) -> dict[str, Any]:
    stamp = datetime.utcnow().strftime("%Y%m%dT%H%M%S")
    safe_to = to_email.replace("@", "_at_")
    folder = OUTBOX_DIR / f"{stamp}_{safe_to}"
    folder.mkdir(parents=True, exist_ok=True)

    meta = {
        "to": to_email,
        "cc": cc,
        "subject": subject,
        "body": body,
        "pdf_path": pdf_path,
        "mode": "outbox",
    }
    (folder / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    (folder / "body.txt").write_text(body, encoding="utf-8")

    pdf_source = Path(pdf_path)
    if pdf_source.exists():
        (folder / pdf_source.name).write_bytes(pdf_source.read_bytes())

    return {"sent": True, "mode": "outbox", "outbox_path": str(folder)}


def send_email_with_attachment(
    to_email: str,
    subject: str,
    body: str,
    pdf_path: str,
    cc: str | None = None,
) -> dict[str, Any]:
    if not settings.smtp_host:
        return _save_to_outbox(to_email, subject, body, pdf_path, cc)

    message = MIMEMultipart()
    message["From"] = settings.smtp_from or settings.smtp_user
    message["To"] = to_email
    message["Subject"] = subject
    if cc:
        message["Cc"] = cc

    message.attach(MIMEText(body, "plain", "utf-8"))

    pdf_file = Path(pdf_path)
    with pdf_file.open("rb") as handle:
        attachment = MIMEApplication(handle.read(), _subtype="pdf")
        attachment.add_header("Content-Disposition", "attachment", filename=pdf_file.name)
        message.attach(attachment)

    recipients = [to_email]
    if cc:
        recipients.append(cc)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30) as server:
        if settings.smtp_use_tls:
            server.starttls()
        if settings.smtp_user:
            server.login(settings.smtp_user, settings.smtp_password)
        server.sendmail(message["From"], recipients, message.as_string())

    return {"sent": True, "mode": "smtp", "to": to_email}
