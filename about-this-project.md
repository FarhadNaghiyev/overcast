Overcast ("Reclaiming the Cloud" / Buludu geri qazanırıq) is a multi-cloud cost optimization (FinOps) platform designed to help organizations detect cloud waste and calculate verifiable financial savings across Microsoft Azure, Amazon Web Services (AWS), and Google Cloud.

Developed as an academic/laboratory software engineering and project management initiative, the project combines automated FinOps, declarative GitOps, and layered DevSecOps practices over an 8-week (8-sprint) timeline with a 5-person team and a baseline budget of $5,775.

1. Core Problem & Value Proposition

Organizations lose an estimated 29% of their cloud budgets to hidden waste—such as idle, oversized, or forgotten virtual machines and servers—while struggling with incompatible billing formats across different cloud providers. Overcast addresses this through four key differentiators compared to existing native or third-party cloud tools:

⚬ Multi-Cloud Unification: Ingests billing CSV files from Azure, AWS, and Google Cloud and normalizes them into a single unified data schema.
⚬ Zero-Access Security: Unlike competing platforms that demand direct read-access permissions to live cloud accounts, Overcast operates strictly via uploaded billing CSV files, eliminating account-level credential risks.
⚬ Deterministic Accuracy: Instead of relying on opaque "black-box" estimation logic, Overcast uses deterministic, rule-based calculations so that uploading the same file always produces the exact same auditable dollar-savings figure.
⚬ Proven Infrastructure Resilience ("The Phoenix Test"): The platform proves its own reliability and cost-efficiency by automatically destroying its cloud infrastructure (AKS, PostgreSQL, Application Gateway) every night at 00:00 and rebuilding it cleanly from code via GitOps (Terraform, Helm, GitHub Actions) by 08:00—operating on a 16-hour daily schedule that cuts its own cloud hosting costs by 33%.

2. Functional Workflow & Requirements

The system processes cloud billing data through a five-stage pipeline (FT1–FT5) governed by MoSCoW-prioritized acceptance criteria (T1–T7):

1. Upload (FT1 / T1): Users upload billing CSV exports from Azure, AWS, and Google Cloud with zero parsing errors.
2. Parsing & Normalization (FT2 / T2): A unified parser maps disparate provider columns into a standardized database schema.
3. Waste Detection (FT3 / T3): Rule-based engines scan the normalized records to flag idle, oversized, or orphaned resources (100% match against test scenarios).
4. Deterministic Savings Calculation (FT4 / T4): Calculates exact dollar savings per finding using reproducible formulas.
5. Reporting & Monitoring (FT5 / T7): Displays executive summary cards and detailed findings on an interactive dashboard, backed by OIDC authentication and private networking (T5).

3. Project Management & Methodology

Overcast uses a Hybrid Project Management methodology that pairs upfront traditional planning (Project Charter, Work Breakdown Structure, resource allocation, and fixed budget baseline) with Agile/Scrum execution (eight 1-week sprints, daily 15-minute standups, sprint reviews, and retrospectives). Progress and bottlenecks are tracked using SMART goals and a Cumulative Flow Diagram (CFD) monitoring 24 Product Backlog items across To Do, In Progress, and Done states.

Team & Roles (320 Total Hours)

⚬ Elman (DevOps & Team Lead / Scrum Master): Leads infrastructure-as-code (Terraform/Azure), CI/CD pipelines, the Phoenix Test automation, and removes team impediments.
⚬ Kenan (Data Engineer & Product Owner): Defines the Product Backlog, manages data schemas, handles cost/schedule estimation, and oversees financial calculations.
⚬ Lale (Backend Developer): Builds the core parsers, database layer, waste-detection rules, savings APIs, and UAT/DoD verification.
⚬ Ferhad (Full-Stack Developer): Develops the user interface, CSV upload pages, and interactive FinOps summary dashboards.
⚬ Ferid (QA & Cybersecurity Specialist): Manages OIDC authentication, private network security scans, automated test suites, and defect logging.

8-Sprint Execution Roadmap

Sprint / Week	Phase	Primary Goal & Deliverables
Sprint 1	Architecture	Repository setup, CI/CD pipeline skeleton, and requirements sign-off.
Sprint 2	Architecture	Automated Azure environment provisioning via Terraform (AKS, PostgreSQL, networking).
Sprint 3	Core Build	Azure CSV parser and unified database schema validation (T1, T2).
Sprint 4	Core Build	AWS and Google Cloud parsers plus the multi-cloud upload UI.
Sprint 5 (MVP)	Core Build	Waste-detection rules, deterministic dollar-savings engine, and initial dashboard cards (T3, T4).
Sprint 6	Test & Sec	Full analytics dashboard and automated nightly teardown/morning rebuild (Phoenix Test, T6).
Sprint 7	Test & Sec	OIDC login, private network hardening (T5), security scanning, and User Acceptance Testing (UAT).
Sprint 8	Handover	Bug fixes (target: 0 Critical, \le 3 High, \le 10 Medium), documentation, and final demo.

4. Budget & Cost Estimation

Kenan formulated the project budget using a combination of Parametric, Analogous, Expert Judgment, Three-Point (PERT), and Bottom-Up estimation techniques across five WBS work packages (billed at a direct labor rate of $15/hour across 320 hours):

⚬ Direct Labor (320 hrs \times $15/hr): $4,800 (83.1%) — split across Backend & Data (90 hrs / $1,350), Infrastructure (70 hrs / $1,050), Frontend (60 hrs / $900), Security & QA (60 hrs / $900), and Management (40 hrs / $600).
⚬ Azure Cloud Hosting: $400 (6.9%) — reduced from $600 via the 33% savings achieved by the nightly Phoenix Test shutdown.
⚬ Domain, DNS & SSL: $50 (0.9%) — software tools (Git, Helm, Grafana) cost $0 by using open-source software.
⚬ Contingency Reserve (10%): $525 (9.1%) — buffer for known risks.
⚬ Approved Cost Baseline: $5,775 (distributed across Phase 1: $1,250; Phase 2: $2,650; Phase 3: $1,275; Phase 4: $600).
⚬ Maximum Budget Limit: $6,063 (includes an additional 5% / $288 Management Reserve held by the course instructor/sponsor for unknown risks).