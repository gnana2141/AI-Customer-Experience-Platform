# ROLE AND OBJECTIVE

Act as a Principal Software Architect, Senior AI Engineer, Senior UX Designer, DevOps Engineer, and Technical Product Manager.

Design and develop an original, enterprise-grade Agentic AI Customer Experience Platform called **NexusCX**.

The platform should demonstrate my competencies as a Senior Technical Product Manager targeting Meta, Amazon, Google, Apple, Netflix, and Microsoft.

Build a functional, technically credible, visually polished portfolio product rather than a static dashboard or conceptual prototype.

# 1. PRODUCT VISION

Create a unified customer experience platform that intelligently manages customer interactions across multiple communication channels using autonomous AI agents, contextual knowledge retrieval, intelligent routing, workflow automation, and human-assisted escalation.

The platform should address:

- Fragmented customer communication channels.
- High customer support resolution times.
- Repetitive customer service tasks.
- Inconsistent customer experiences.
- Inefficient agent routing.
- Lack of real-time operational intelligence.
- Limited visibility into AI performance and reliability.

# 2. PRODUCT OBJECTIVES

Design the platform to measure and optimize:

- First Contact Resolution (FCR).
- Average Handling Time (AHT).
- Customer Satisfaction Score (CSAT).
- AI resolution rate.
- Human escalation rate.
- Average response latency.
- SLA compliance.
- Cost per resolution.
- AI response groundedness.
- Operational efficiency.

Treat improvement targets as product hypotheses until validated. Never fabricate measured results.

# 3. CORE PRODUCT MODULES

## Module A: Omnichannel Communication Hub

Develop a unified customer support inbox supporting:

- Web chat.
- Email.
- SMS.
- Voice transcripts.
- Social media messages.

Functional requirements:

- Unified conversation history.
- Customer identity and interaction context.
- Conversation categorization.
- Real-time message updates.
- Customer sentiment analysis.
- Priority classification.
- Conversation ownership.
- Internal notes and agent collaboration.
- Search and filtering.

Use simulated channel adapters when external integrations or credentials are unavailable. Clearly label simulated integrations.

## Module B: Agentic AI Orchestration

Build a multi-agent orchestration framework featuring:

1. **Intent Recognition Agent:** Identifies customer intent and classifies incoming requests.
2. **Knowledge Retrieval Agent:** Retrieves relevant information from approved knowledge sources.
3. **Customer Context Agent:** Retrieves customer history, preferences, and account information.
4. **Resolution Agent:** Determines and executes appropriate resolution workflows.
5. **Routing Agent:** Assigns conversations based on priority, complexity, availability, and expertise.
6. **Compliance Agent:** Detects privacy concerns, sensitive information, and policy violations.
7. **Escalation Agent:** Determines when human intervention is required.
8. **Quality Evaluation Agent:** Evaluates response quality, accuracy, and groundedness.

Use LangGraph or an appropriate state-machine framework to coordinate agents.

Implement a bounded, observable workflow with timeouts, retries, fallback mechanisms, and clear termination conditions.

Do not allow AI agents to execute sensitive actions without appropriate authorization.

## Module C: Retrieval-Augmented Generation

Implement a RAG-powered knowledge management system.

Capabilities:

- Document upload and ingestion.
- PDF, Markdown, and text processing.
- Document chunking.
- Embedding generation.
- Vector similarity search.
- Metadata filtering.
- Relevant passage retrieval.
- Source citations.
- Knowledge version management.
- Retrieval quality evaluation.

Use PostgreSQL with pgvector or an equivalent vector database.

Prevent unsupported responses by implementing confidence checks and human escalation when insufficient knowledge is available.

## Module D: Intelligent Routing Engine

Develop a rules-based and AI-assisted routing engine considering:

- Customer intent.
- Conversation complexity.
- Customer sentiment.
- Agent skill sets.
- Agent availability.
- Queue workload.
- SLA requirements.
- Language preferences.
- Escalation history.

Provide an explainable routing decision showing why a conversation was assigned to a particular AI agent or human representative.

Allow administrators to configure routing rules.

## Module E: Human-in-the-Loop

Develop an agent workspace that supports:

- AI-to-human conversation transfer.
- Conversation summarization.
- AI-generated response suggestions.
- Editable draft responses.
- Escalation reason tracking.
- Approval workflows.
- Supervisor intervention.
- Feedback collection.
- Manual overrides.

Ensure the complete customer conversation and relevant context are preserved during handoff.

## Module F: Workflow Automation

Develop a configurable workflow engine with demonstration use cases:

- Order status inquiries.
- Password reset requests.
- Billing disputes.
- Refund requests.
- Appointment rescheduling.
- Technical troubleshooting.
- Customer complaints.

Use mock backend services for demonstration.

Require human approval for sensitive or high-impact actions, such as issuing refunds or changing account permissions.

Maintain idempotency and audit records for workflow execution.

## Module G: Customer 360

Create a comprehensive customer profile displaying:

- Customer information.
- Interaction history.
- Existing support cases.
- Previous resolutions.
- Customer preferences.
- Sentiment trends.
- Open issues.
- Customer segmentation.

Use synthetic customer records exclusively.

## Module H: Analytics and Intelligence

Create a real-time analytics dashboard displaying:

- Total conversations.
- AI-resolved conversations.
- Human-resolved conversations.
- Resolution rates.
- Average response and handling times.
- Queue distribution.
- Customer sentiment.
- SLA performance.
- Escalation reasons.
- AI token consumption and estimated cost.

Include date filters, drill-down capabilities, and clear metric definitions.

## Module I: AI Evaluation and Observability

Implement an AI evaluation framework measuring:

- Intent classification accuracy.
- Retrieval relevance.
- Response groundedness.
- Hallucination risk.
- Task completion.
- Response latency.
- Token consumption.
- Safety and compliance.
- Escalation appropriateness.

Include a reproducible evaluation dataset with labeled synthetic customer scenarios.

Compare a baseline knowledge-retrieval approach against the agentic workflow using actual test results.

Expose agent execution traces, tool calls, routing decisions, and evaluation outcomes without exposing confidential prompts or sensitive information.

# 4. USER EXPERIENCE

Design an original, premium enterprise SaaS interface with:

- Responsive layouts.
- Light and dark modes.
- Accessible typography and interactions.
- Consistent design system.
- Professional data visualizations.
- Smooth navigation.
- Meaningful loading, empty, and error states.

Primary navigation:

- Overview.
- Unified Inbox.
- AI Agents.
- Customer 360.
- Workflows.
- Knowledge Base.
- Routing Rules.
- Analytics.
- AI Evaluation.
- Audit Logs.
- Settings.

Do not copy the proprietary interface of any existing commercial platform.

# 5. RECOMMENDED TECHNOLOGY STACK

## Frontend

- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Recharts.

## Backend

- Python.
- FastAPI.
- REST APIs.
- WebSockets or Server-Sent Events.
- Pydantic.

## AI and Orchestration

- LangGraph.
- LangChain where necessary.
- Provider-agnostic LLM interface.
- Structured model outputs.
- Embedding model integration.

## Data Layer

- PostgreSQL.
- pgvector.
- SQLAlchemy.
- Alembic database migrations.
- Redis only where justified by demonstrated requirements.

## Authentication

- Secure session-based or token-based authentication.
- Role-based access control.
- Administrator, supervisor, and support agent roles.

## Infrastructure

- Docker and Docker Compose.
- GitHub Actions.
- Automated linting and testing.
- Environment-based configuration.
- Vercel and Render deployment compatibility.

Choose compatible dependencies, document the selected versions, and avoid unnecessary architectural complexity.

# 6. SECURITY AND RESPONSIBLE AI

Implement:

- Secure authentication and authorization.
- Input validation.
- Rate limiting.
- Secrets management.
- PII detection and masking.
- Prompt injection defenses.
- Tool execution allowlists.
- Human approval for sensitive actions.
- Audit logging.
- Data access controls.
- Tenant isolation if multi-tenancy is implemented.
- Protection against accidental data leakage.

Never hardcode API keys, passwords, or credentials.

Provide an .env.example file.

Do not claim SOC 2, HIPAA, GDPR, or other regulatory compliance certifications. Instead, document the implemented controls and remaining compliance gaps.

# 7. SYSTEM DESIGN DELIVERABLES

Produce architectural documentation covering:

- High-level architecture.
- Component architecture.
- API design.
- Database schema and ER diagrams.
- Agent orchestration flow.
- RAG ingestion and retrieval pipelines.
- Conversation lifecycle.
- Human escalation workflow.
- Authentication and authorization.
- Failure handling.
- Scalability considerations.
- Architectural decisions and trade-offs.

Use Mermaid diagrams within Markdown documentation.

Explain why each major technology and architectural decision was selected.

# 8. PRODUCT MANAGEMENT DELIVERABLES

Create professional documentation that demonstrates senior-level product management competencies.

Required documents:

- Product Vision.
- Product Requirements Document (PRD).
- Customer personas.
- Jobs-to-be-Done analysis.
- Customer journey map.
- Market and competitive analysis, with sources for factual claims.
- Prioritization using RICE.
- MVP scope.
- Product roadmap.
- User stories and acceptance criteria.
- Product analytics instrumentation plan.
- KPI definitions and success criteria.
- Experimentation plan.
- Go-to-market strategy.
- Risk register.
- Architectural Decision Records.
- Product retrospective.

Distinguish validated customer research from assumed or hypothetical personas.

# 9. GITHUB REPOSITORY

Organize the project into a maintainable repository:

- frontend/
- backend/
- agents/
- infrastructure/
- docs/
- tests/
- evaluation/
- sample-data/
- scripts/
- .github/workflows/

Root files:

- README.md
- LICENSE
- CONTRIBUTING.md
- SECURITY.md
- .env.example
- docker-compose.yml

The README must include:

- Product overview.
- Problem statement.
- Product screenshots.
- Architecture diagram.
- Core features.
- Technology stack.
- Installation instructions.
- Demo credentials for synthetic accounts.
- Evaluation results.
- API documentation.
- Product roadmap.
- Known limitations.
- Future enhancements.

# 10. IMPLEMENTATION ROADMAP

Implement the product incrementally.

## Phase 1: Foundation

- Repository setup.
- Frontend and backend architecture.
- Database schema.
- Synthetic customer records.
- Authentication.
- Unified inbox.

## Phase 2: AI Capabilities

- Knowledge ingestion.
- RAG retrieval.
- AI agent orchestration.
- Intent classification.
- Intelligent routing.
- AI response generation.

## Phase 3: Operational Workflows

- Human escalation.
- Workflow approvals.
- Customer 360.
- Conversation management.
- Audit logging.

## Phase 4: Intelligence

- Analytics dashboard.
- AI evaluation.
- Experimentation framework.
- Performance metrics.

## Phase 5: Production Readiness

- Automated testing.
- Security review.
- Accessibility validation.
- Deployment configuration.
- Documentation.
- Demo preparation.

Prioritize a fully functional end-to-end vertical slice before expanding the platform.

# 11. ACCEPTANCE CRITERIA

The completed MVP must demonstrate:

- A customer submits a support request through the chat interface.
- The platform identifies the customer's intent.
- Relevant knowledge is retrieved with source references.
- The AI agent generates a grounded response.
- The routing engine determines the appropriate resolution path.
- The customer receives a response or is transferred to a human.
- Human agents can access the complete conversation history.
- Sensitive actions require human approval.
- Conversation metrics update based on actual system events.
- Every important decision is recorded in an audit trail.
- The system handles errors gracefully.
- Automated tests validate critical workflows.
- The application runs locally using documented setup instructions.

Provide a deterministic demonstration mode that works without paid LLM credentials.

# 12. FINAL EXECUTION INSTRUCTIONS

Before implementation:

1. Inspect the existing workspace and repository.
2. Identify assumptions and clarify critical uncertainties.
3. Create the product requirements and implementation plan.
4. Define the architecture and acceptance criteria.
5. Implement the smallest functional end-to-end workflow.
6. Validate functionality before expanding scope.
7. Run tests, resolve defects, and document remaining limitations.
8. Prepare the final GitHub repository and deployment instructions.

Never present nonfunctional buttons, fabricated API integrations, placeholder metrics, or untested features as completed functionality.

Build a polished, demonstrable portfolio project that communicates strategic product thinking, technical depth, customer obsession, responsible AI, and execution excellence.