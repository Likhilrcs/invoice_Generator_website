#!/usr/bin/env python3
"""Run the Bahikhata invoice delivery agent."""

import uvicorn

from app.config import settings

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.agent_port, reload=True)
