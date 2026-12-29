"""
Redpanda consumer management command for smart meter readings.

Limitations (Phase 2):
- No dead-letter queue (DLQ) is implemented; malformed payloads are logged and
  their offset is committed so the consumer does not stall indefinitely.
- Transient database errors stop processing without committing the offset so
  the message can be retried on restart.
"""

import json
import logging

from confluent_kafka import Consumer, KafkaError
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import DatabaseError
from rest_framework.exceptions import ValidationError

from modules.meters.services import process_meter_reading_event

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Consume smart meter reading events from Redpanda and store them in PostgreSQL."

    def add_arguments(self, parser: object) -> None:
        parser.add_argument(  # type: ignore[attr-defined]
            "--group-id",
            default="meter-ingestion-consumer",
            help="Kafka consumer group ID.",
        )
        parser.add_argument(  # type: ignore[attr-defined]
            "--max-messages",
            type=int,
            default=0,
            help="Optional maximum number of messages to process before exiting (0 = run forever).",
        )

    def handle(self, *args: object, **options: object) -> None:
        group_id = str(options["group_id"])
        max_messages = int(options["max_messages"])  # type: ignore[arg-type]

        consumer = Consumer(
            {
                "bootstrap.servers": settings.REDPANDA_BROKERS,
                "group.id": group_id,
                "auto.offset.reset": "earliest",
                "enable.auto.commit": False,
            }
        )
        consumer.subscribe([settings.METER_READINGS_TOPIC])
        self.stdout.write(
            self.style.SUCCESS(
                f"Subscribed to {settings.METER_READINGS_TOPIC} on {settings.REDPANDA_BROKERS}"
            )
        )

        processed = 0
        try:
            while max_messages == 0 or processed < max_messages:
                msg = consumer.poll(timeout=1.0)
                if msg is None:
                    continue
                if msg.error():
                    if msg.error().code() == KafkaError._PARTITION_EOF:
                        continue
                    logger.error("Kafka consumer error: %s", msg.error())
                    continue

                try:
                    payload = json.loads(msg.value().decode("utf-8"))
                    _, created = process_meter_reading_event(payload)
                    consumer.commit(message=msg, asynchronous=False)
                    processed += 1
                    status_label = "stored" if created else "duplicate-skipped"
                    logger.info("Processed meter event (%s) offset=%s", status_label, msg.offset())
                except (json.JSONDecodeError, UnicodeDecodeError, ValidationError) as exc:
                    logger.error(
                        "Invalid meter event payload at offset=%s: %s",
                        msg.offset(),
                        exc,
                    )
                    consumer.commit(message=msg, asynchronous=False)
                except DatabaseError:
                    logger.exception(
                        "Database error at offset=%s; stopping without committing offset.",
                        msg.offset(),
                    )
                    raise
        except KeyboardInterrupt:
            self.stdout.write("Stopping meter event consumer...")
        finally:
            consumer.close()
