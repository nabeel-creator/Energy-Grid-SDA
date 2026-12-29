"""Shared domain and API exception definitions."""


class SimulationBoundaryError(RuntimeError):
    """Raised if an operation attempts to violate the simulated-only safety boundary."""
