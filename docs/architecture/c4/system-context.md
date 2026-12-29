# C4 Level 1 — System Context Diagram

**Status:** Draft (Template)

## Overview
<!-- TODO(Phase 1): Document external actors (Grid Operator, Utility Customer, Synthetic Simulators) and system boundary. -->

```mermaid
flowchart LR
    Operator["Grid Operator (Simulated)"] --> Platform["National Energy Grid Platform"]
    Customer["Utility Customer (Simulated)"] --> Platform
    Simulators["Synthetic Meter & Weather Simulators"] --> Platform
    Platform --> ScadaSim["Isolated SCADA Control Simulator"]
```
