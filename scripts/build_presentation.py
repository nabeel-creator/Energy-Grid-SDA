"""Generate editable 16:9 PowerPoint presentation for Project 26."""

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt

BG_NAVY = RGBColor(11, 19, 43)
PANEL_SLATE = RGBColor(28, 37, 65)
ACCENT_EMERALD = RGBColor(16, 185, 129)
ACCENT_AMBER = RGBColor(245, 158, 11)
TEXT_WHITE = RGBColor(248, 250, 252)
TEXT_MUTED = RGBColor(148, 163, 184)

SLIDES: list[tuple[str, str, list[str], str]] = [
    (
        "National Energy Grid Management & Demand Response Platform",
        "Project 26 — Software Design and Architecture Capstone",
        [
            "Simulated Enterprise-Style Electricity Utility Platform",
            "Modular Monolith (Django + DRF) + Event-Driven Ingestion (Redpanda)",
            "Next.js TypeScript Operational Dashboard | NetworkX | Scikit-learn | OR-Tools",
            "Safety Boundary: 100% Synthetic Data & Isolated Control Simulation",
        ],
        "Introduce Project 26 and emphasize the simulated academic safety boundary.",
    ),
    (
        "The Problem",
        "Why Electricity Distribution Management Is Hard",
        [
            "Fragmented Telemetry: Smart meter streams arrive out of order or duplicated.",
            "Manual Outage Tracing: Operators need fast fault-to-customer correlation.",
            "Capacity Risks: Blindly switching feeders during outages causes overloads.",
            "Peak Demand Stress: Utilities need fair demand reduction & accurate billing.",
        ],
        "Explain the four operational pain points utilities face without integrated software.",
    ),
    (
        "Project Vision & Safety Constraint",
        "Unified Operations Under Strict Simulation Isolation",
        [
            "Unify asset registry, meter ingestion, forecasting, outages, restoration, DER, DR, and billing.",
            "NEVER connect to physical SCADA, real equipment, or live utility customer data.",
            "Enforced via SIMULATION_MODE=simulated (packages/grid_domain/safety.py).",
            "Simulated SCADA runs on isolated Docker network control_sim_net (internal: true).",
        ],
        "Emphasize defense-in-depth safety isolation and synthetic-only data.",
    ),
    (
        "Key Features & User Roles",
        "Role-Based Access Control Backed by Django Groups",
        [
            "6 Roles: Administrator, Grid Operator, Grid Planner, Forecast Analyst, DR Manager, Customer.",
            "Internal endpoints protected by JWT + IsInternalGridUser (Customer -> 403).",
            "Core Capabilities: Asset CRUD, NetworkX Topology, Redpanda Pipeline, Forecasting.",
            "Operations: Outage BFS, OR-Tools Restoration, DER Dispatch, DR & Revisioned Billing.",
        ],
        "Walk through the 6 roles and how internal APIs are protected.",
    ),
    (
        "System Context (C4 Level 1)",
        "Actors, Platform Boundary, and Simulated External Systems",
        [
            "Grid Operators & Analysts -> Next.js Web Dashboard (14 routes).",
            "Synthetic Simulators -> Django REST Ingestion API & Fault Simulator.",
            "Platform -> Isolated SCADA Simulator (control_sim_net, zero host ports).",
            "Observability -> Optional Prometheus & Grafana monitoring profile.",
        ],
        "Describe the C4 Level 1 context and external boundaries.",
    ),
    (
        "System Architecture (C4 Level 2)",
        "Modular Monolith + Asynchronous Event Consumer",
        [
            "Why Modular Monolith? Shared ACID transactions across 11 modules without 10-service overhead.",
            "Synchronous REST: Next.js -> Django + DRF -> PostgreSQL / TimescaleDB + Redis.",
            "Asynchronous Ingestion: POST /api/meters/readings/ (202) -> Redpanda -> meter-consumer.",
            "In-Memory Graph & Solvers: NetworkX, Scikit-learn RandomForest, Google OR-Tools CP-SAT.",
        ],
        "Defend the modular monolith decision and explain sync vs async flows.",
    ),
    (
        "Database & Grid Topology",
        "Relational Integrity + In-Memory NetworkX Graph",
        [
            "5-Tier Hierarchy: Substation -> Feeder -> Transformer -> Customer -> Meter (PROTECT FKs).",
            "Exact Arithmetic: DecimalField for all kW, kWh, V, A, and currency values.",
            "Topology Extensions: GridConnection & GridSwitch for switchable backup tie paths.",
            "NetworkX builds an undirected nx.Graph directly from PostgreSQL (no separate graph DB).",
        ],
        "Explain PostgreSQL as source of truth and NetworkX in-memory projection.",
    ),
    (
        "Smart Meter Data Pipeline",
        "Event-Driven, Idempotent Time-Series Ingestion",
        [
            "1. simulate_meter_readings generates category-based synthetic kWh/V/A payloads.",
            "2. POST /api/meters/readings/ validates & flushes to Redpanda (meter.readings.v1).",
            "3. consume_meter_events disables auto-commit; commits offset ONLY after DB write.",
            "4. MeterReading.event_id (UUID, unique=True) prevents duplicate storage on redelivery.",
        ],
        "Trace the Redpanda pipeline and explain manual offset commits + idempotency.",
    ),
    (
        "Intelligence & Optimization Algorithms",
        "Explainable ML, Graph Traversal, and Exact Constraints",
        [
            "Load Forecasting: 48h+ contiguous series, 80/20 chronological split, Baseline vs RandomForest.",
            "Outage Correlation: Marks faulted asset inactive; NetworkX BFS finds unreachable customers.",
            "Restoration: Greedy priority baseline vs OR-Tools CP-SAT binary optimization.",
            "Zero Violations: Every accepted restoration plan enforces feeder, transformer & tie limits.",
        ],
        "Compare Greedy vs OR-Tools and explain why chronological splitting prevents leakage.",
    ),
    (
        "Safety Validation, DER & Demand Response",
        "Independent Safety Gate & Fair Load Balancing",
        [
            "Independent Safety Gate (audit/safety.py): Re-validates switches & DER at execution time.",
            "Every APPROVED or REJECTED decision is logged immutably to ControlAuditLog.",
            "DER Simulation: Solar daylight/weather curve + Battery SoC charge/discharge limits.",
            "Demand Response & Billing: Proportional DR (0.00% fairness spread) + revisioned Bills.",
        ],
        "Highlight independent safety validation and proportional DR fairness.",
    ),
    (
        "Implementation & Live Demonstration",
        "14-Route Next.js Operational Dashboard",
        [
            "Phase 2 Pages: Login, Overview, Grid Assets, Grid Topology, Smart Meters, Readings, Status.",
            "Phase 3 Pages: Load Forecasting, Outages, Restoration, DER, Demand Response, Billing.",
            "Demo Storyline: Seed Grid -> Ingest Readings -> Forecast -> Fault -> Restore -> DER/DR -> Bill.",
            "Every page includes loading, empty, and explicit API error states.",
        ],
        "Summarize the implemented UI pages and end-to-end demo flow.",
    ),
    (
        "Verification & Measured Results",
        "Automated Quality Gates Passing",
        [
            "Backend Linting: ruff check . -> All checks passed (0 errors).",
            "Django System Check: manage.py check -> 0 issues.",
            "Automated Test Suite: pytest -v -> 40/40 tests passed in 12.57s (SQLite test DB).",
            "Frontend Build: npm run lint, tsc --noEmit, next build -> 0 errors across 14 routes.",
        ],
        "Present only verified facts from our test and build runs.",
    ),
    (
        "Limitations & Future Scope",
        "Honest Assessment & Phase 4 Roadmap",
        [
            "Docker Desktop was stopped on host: live multi-container benchmarks not yet measured.",
            "Consumer logs malformed JSON without a Dead-Letter Queue (DLQ) topic.",
            "Restoration uses capacity-constrained graph model rather than AC power-flow equations.",
            "Future: Live Compose integration benchmarks, DLQ topic, Grafana dashboard JSONs.",
        ],
        "Be transparent about current limitations and future improvements.",
    ),
    (
        "Conclusion",
        "Engineering Value & Key Takeaways",
        [
            "Clean, defendable Django modular monolith + isolated async meter consumer.",
            "Real algorithms: Scikit-learn forecasting, NetworkX BFS, OR-Tools CP-SAT optimization.",
            "Defense-in-depth safety: Network isolation + independent audit-logged safety gate.",
            "40/40 automated tests and full TypeScript production build verified.",
        ],
        "Wrap up the project's architectural and engineering contribution.",
    ),
]


def build_deck(output_path: Path) -> None:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    for idx, (title, subtitle, bullets, notes) in enumerate(SLIDES, start=1):
        slide = prs.slides.add_slide(blank_layout)

        # Background fill
        bg = slide.background.fill
        bg.solid()
        bg.fore_color.rgb = BG_NAVY

        # Top accent bar
        bar = slide.shapes.add_shape(1, Inches(0), Inches(0), Inches(13.333), Inches(0.12))
        bar.fill.solid()
        bar.fill.fore_color.rgb = ACCENT_EMERALD
        bar.line.fill.background()

        # Slide number badge
        num_box = slide.shapes.add_textbox(Inches(12.2), Inches(0.25), Inches(0.9), Inches(0.4))
        num_tf = num_box.text_frame
        num_p = num_tf.paragraphs[0]
        num_p.text = f"{idx} / {len(SLIDES)}"
        num_p.font.size = Pt(12)
        num_p.font.color.rgb = TEXT_MUTED

        # Title
        title_box = slide.shapes.add_textbox(Inches(0.7), Inches(0.4), Inches(11.4), Inches(0.9))
        tf = title_box.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(30 if idx > 1 else 34)
        p.font.bold = True
        p.font.color.rgb = TEXT_WHITE

        # Subtitle
        sub_box = slide.shapes.add_textbox(Inches(0.7), Inches(1.25), Inches(11.8), Inches(0.5))
        sub_tf = sub_box.text_frame
        sub_tf.word_wrap = True
        sp = sub_tf.paragraphs[0]
        sp.text = subtitle
        sp.font.size = Pt(16)
        sp.font.color.rgb = ACCENT_EMERALD if idx != 2 else ACCENT_AMBER

        # Content panel
        panel = slide.shapes.add_shape(1, Inches(0.7), Inches(1.95), Inches(11.9), Inches(4.8))
        panel.fill.solid()
        panel.fill.fore_color.rgb = PANEL_SLATE
        panel.line.color.rgb = RGBColor(51, 65, 85)

        body_box = slide.shapes.add_textbox(Inches(1.0), Inches(2.2), Inches(11.3), Inches(4.3))
        btf = body_box.text_frame
        btf.word_wrap = True
        for b_idx, bullet in enumerate(bullets):
            bp = btf.paragraphs[0] if b_idx == 0 else btf.add_paragraph()
            bp.text = f"•  {bullet}"
            bp.font.size = Pt(19)
            bp.font.color.rgb = TEXT_WHITE
            bp.space_after = Pt(16)

        # Speaker notes
        slide.notes_slide.notes_text_frame.text = notes

    prs.save(output_path)


if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "docs" / "presentation" / "presentation.pptx"
    build_deck(out)
    print(f"Generated {out}")
