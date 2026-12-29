"""Safety guardrails enforcing the simulated-only academic boundary."""

import os


def assert_simulated_environment() -> None:
    """Verify the runtime is explicitly configured for simulated operation only."""
    mode = os.environ.get("SIMULATION_MODE", "simulated").strip().lower()
    if mode != "simulated":
        raise RuntimeError(
            "Safety violation: SIMULATION_MODE must be 'simulated'. "
            "Connections to real SCADA or live grid assets are strictly prohibited."
        )
