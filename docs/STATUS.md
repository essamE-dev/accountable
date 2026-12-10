The project has not yet started.

- Intent: `docs/intent.md` reviewed and clarified (delete behaviour, stage probabilities, Won/Lost handling, required fields, dashboard range, sample data size). No code yet.
- Spec: `docs/spec.md` written and its concerns agreed. `docs/TECH_STACK.md` updated with the chosen libraries, ports and database path. No code yet.
- Mockups: three dashboard and pipeline designs in `docs/mockups/`. Mockup 1 (`1-calm`) is chosen, and `docs/spec.md` section 5 now follows it.
- Plan: `docs/plan.md` written (files, phased order of work, risks, proof). No code yet.
- Traceability: every requirement in `docs/spec.md` has an ID (74 in all). Each phase in `docs/plan.md` lists the IDs it delivers, and plan section 5 maps every ID to a phase and a proof, with a command that lists any ID left out. Gaps found and fixed in the plan: 1024px check, industry suggestions, hover for full money figures, activity form contact order, form stage change going to the top of the column, orphan labels on cards, organization list counts, pipeline search, keyboard moves, and six dashboard panels (not five). No code yet.
- Structure: the backend and frontend in `docs/plan.md` (section 1) and `docs/spec.md` (section 8) are now grouped by feature (organizations, contacts, deals, activities, pipeline, dashboard), with `core/` and `shared/` for what features share. This is so features like sign-in can be added later without spreading changes across shared files. No code yet.
