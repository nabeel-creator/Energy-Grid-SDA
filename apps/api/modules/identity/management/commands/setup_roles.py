"""Management command to create the required platform user role groups."""

from django.core.management.base import BaseCommand

from modules.identity.roles import ALL_ROLES, ensure_roles_exist


class Command(BaseCommand):
    help = "Create standard Django Groups for National Energy Grid platform roles."

    def handle(self, *args: object, **options: object) -> None:
        created = ensure_roles_exist()
        if created:
            self.stdout.write(
                self.style.SUCCESS(f"Created role groups: {', '.join(created)}")
            )
        else:
            self.stdout.write(
                f"All {len(ALL_ROLES)} role groups already exist."
            )
