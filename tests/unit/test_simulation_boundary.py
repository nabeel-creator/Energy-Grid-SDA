"""Unit tests for the simulated-only safety boundary."""

import pytest

from packages.grid_domain import assert_simulated_environment


def test_simulation_boundary_allows_simulated_mode(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SIMULATION_MODE", "simulated")
    assert_simulated_environment()


def test_simulation_boundary_blocks_non_simulated_mode(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SIMULATION_MODE", "production")
    with pytest.raises(RuntimeError, match="SIMULATION_MODE must be 'simulated'"):
        assert_simulated_environment()
