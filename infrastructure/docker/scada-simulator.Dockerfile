FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app
COPY simulators/scada_simulator /app/simulators/scada_simulator

EXPOSE 8090

CMD ["python", "-m", "simulators.scada_simulator.server"]
