"""Redpanda (Kafka-compatible) producer helpers for meter reading events."""

import json
import logging
from typing import Any

from confluent_kafka import KafkaException, Producer
from django.conf import settings

logger = logging.getLogger(__name__)


class BrokerUnavailableError(RuntimeError):
    """Raised when the Redpanda broker cannot accept or acknowledge an event."""


def publish_meter_reading_event(payload: dict[str, Any]) -> None:
    """
    Publish a validated meter reading event to Redpanda `meter.readings.v1`.

    Uses synchronous flush with delivery callback so the ingestion API only
    returns 202 Accepted after the broker acknowledges receipt.
    """
    delivery_errors: list[str] = []

    def _on_delivery(err: Any, _msg: Any) -> None:
        if err is not None:
            delivery_errors.append(str(err))

    try:
        producer = Producer(
            {
                "bootstrap.servers": settings.REDPANDA_BROKERS,
                "acks": "all",
                "socket.timeout.ms": 3000,
                "message.timeout.ms": 5000,
            }
        )
        producer.produce(
            topic=settings.METER_READINGS_TOPIC,
            key=str(payload["meter_id"]).encode("utf-8"),
            value=json.dumps(payload).encode("utf-8"),
            callback=_on_delivery,
        )
        remaining = producer.flush(timeout=5.0)
    except KafkaException as exc:
        logger.exception("Redpanda producer error")
        raise BrokerUnavailableError(f"Message broker error: {exc}") from exc

    if remaining > 0 or delivery_errors:
        detail = "; ".join(delivery_errors) if delivery_errors else "Broker delivery timed out."
        logger.error("Failed to deliver meter reading event: %s", detail)
        raise BrokerUnavailableError(detail)
