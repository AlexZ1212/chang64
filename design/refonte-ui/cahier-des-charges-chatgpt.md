# Cahier des charges de la refonte UI/UX (préparé par ChatGPT, transmis par Alexandre le 6/12)

Proposition de travail, pas une vérité : voir analyse-6-12.md pour ce qui est validé, contesté ou ajouté.

CONTEXTE ET OBJECTIF — MISSION DE REFONTE UI/UX DE CHANG64
Le document qui suit est un cahier des charges que ChatGPT a préparé à ma demande, à partir de mes objectifs et d'une première analyse de chang64.com.
Il définit une mission de fond : réaliser une refonte complète de la cohérence UI/UX et de la direction artistique du site existant, sans ajouter de fonctionnalités ni modifier les fonctionnalités actuelles.
Important : ce document constitue une proposition de travail, pas une vérité absolue ni une instruction à appliquer aveuglément.
Je souhaite que tu l'abordes avec ton propre regard critique et ton expertise de Fable 5.2.
1. Ton rôle avant de commencer
Avant toute intervention, prends connaissance du cahier des charges dans son intégralité.
Tu es parfaitement autorisé à :

* Remettre en question certaines recommandations de ChatGPT.
* Identifier les éventuelles erreurs, imprécisions ou contradictions.
* Signaler les éléments qui ne correspondent plus à l'état actuel du projet.
* Proposer une meilleure méthodologie.
* Réorganiser les phases de travail si cela permet d'obtenir un meilleur résultat.
* Ajouter des points de vigilance qui auraient été oubliés.
* Recommander des approches graphiques ou techniques plus pertinentes.
* Écarter les recommandations qui seraient contre-productives au regard de l'architecture réelle du projet.

Je préfère une recommandation argumentée et pertinente à une exécution littérale d'une mauvaise consigne.
2. Ta priorité : comprendre le chang64 actuel
Le site a beaucoup évolué ces derniers jours.
Ne pars donc pas du principe que les descriptions, les inventaires, les exemples ou les observations contenus dans le document correspondent nécessairement à la version actuelle.
Le dépôt Git et l'application réellement exécutée constituent tes sources de vérité.
Examine le code, les composants, les routes, les styles et les comportements réels.
Ne réutilise pas aveuglément les conclusions d'anciens audits.
Ne suppose pas qu'une fonctionnalité, une page ou un composant existe simplement parce qu'il est mentionné dans le cahier des charges.
À l'inverse, ne néglige aucun élément existant qui ne serait pas explicitement mentionné.
3. Ce que je cherche réellement à obtenir
Je ne souhaite pas une nouvelle application ni une refonte esthétique radicale.
Je veux que chang64 atteigne un niveau supérieur de finition.
Je souhaite notamment :

* Une cohérence visuelle sur l'ensemble du site.
* Une hiérarchie de l'information claire et naturelle.
* Une navigation logique et homogène.
* Une typographie cohérente.
* Des boutons et contrôles harmonisés.
* Des règles explicites pour les cartes, panneaux et conteneurs imbriqués.
* Un positionnement pertinent de chaque bloc de contenu.
* Une meilleure utilisation des espaces et des alignements.
* Une direction artistique légèrement modernisée, plus affirmée et moins générique.
* Une expérience homogène entre les interfaces de jeu, d'entraînement et les pages pédagogiques.

Je veux éviter l'esthétique générique que l'on associe parfois aux interfaces produites par IA : accumulation de cartes arrondies, dégradés décoratifs, ombres systématiques, composants interchangeables et mise en page répétitive.
Je privilégie une interface sobre, précise, éditoriale, moderne et reconnaissable.
4. Aucune régression fonctionnelle
C'est une contrainte fondamentale.
Cette mission concerne exclusivement la cohérence UI/UX, l'organisation des contenus et la qualité graphique.
Aucune fonctionnalité supplémentaire ne doit être développée.
Aucune fonctionnalité existante ne doit être supprimée ou dégradée.
L'architecture technique doit être préservée autant que possible.
Si tu identifies une amélioration qui nécessiterait de modifier le fonctionnement du produit, présente-la séparément et attends ma validation.
5. Ce que j'attends de toi maintenant
Ne commence pas immédiatement à modifier le code.
Commence par analyser le cahier des charges et confronter ses recommandations à la réalité du projet.
Présente-moi ensuite :

1. Ton appréciation générale de la mission.
2. Les points du cahier des charges que tu valides.
3. Les points que tu souhaites remettre en question ou corriger.
4. Les éventuels oublis que tu identifies.
5. Les risques techniques ou fonctionnels.
6. Les améliorations que tu proposes à la méthodologie.
7. Le plan d'exécution que tu recommandes pour obtenir le meilleur résultat.

Sois exigeant et précis. Ne cherche pas à valider les recommandations de ChatGPT par principe.
Je souhaite que tu confrontes deux regards complémentaires : celui de ChatGPT, qui a formulé le cahier des charges, et le tien, fondé sur ta compréhension réelle du code et du produit.
Une fois cette discussion terminée, nous validerons ensemble le périmètre et la méthodologie avant de lancer les modifications.
L'objectif final est simple : faire de chang64 un produit visuellement abouti, cohérent dans les moindres détails et fidèle à son identité, sans sacrifier ce qui fonctionne déjà.

---



---

# CHANG64 — COMPLETE UI/UX AUDIT, DESIGN SYSTEM HARMONISATION & VISUAL REFINEMENT

## 1. ROLE AND MISSION

Act as a senior product designer, UI/UX architect, design systems specialist and experienced frontend engineer.

You are working on chang64.com, an existing and fully developed chess platform.

Your mission is to conduct a comprehensive UI/UX and visual consistency overhaul of the EXISTING product.

This is NOT a feature development project.
This is NOT a technical rewrite.
This is NOT a redesign from scratch.

The objective is to make the entire product feel like one coherent, carefully art-directed and professionally designed application.

You must inspect the actual repository, understand the existing architecture, identify real inconsistencies and improve the existing interface without changing what the product does.

Think like an experienced design director working with a senior frontend engineering team.

## 2. ABSOLUTE CONSTRAINTS

These rules override all other instructions.

### No new functionality

- Do not introduce new features.
- Do not invent new user journeys.
- Do not add new navigation destinations.
- Do not add new settings or configuration options.
- Do not add new data, statistics, achievements or game modes.
- Do not introduce new dependencies unless strictly necessary and explicitly justified.

### Preserve existing functionality

- Do not remove existing functionality.
- Do not alter chess rules, move validation or game logic.
- Do not modify Stockfish behaviour or engine configuration.
- Do not change puzzle selection, validation or rating algorithms.
- Do not change authentication, account management or data persistence.
- Do not modify APIs, database schemas or business logic.
- Do not alter URLs, SEO architecture, translations or existing content.
- Do not break keyboard navigation, screen reader support or accessibility features.

### Technical discipline

- Inspect the existing implementation before modifying anything.
- Reuse existing components wherever appropriate.
- Prefer consolidating existing styles over creating parallel systems.
- Avoid unnecessary refactoring.
- Avoid rewriting working components without a demonstrable benefit.
- Preserve existing responsive behaviour.
- Preserve all existing states, including empty, loading, error, success and disabled states.

When a proposed visual improvement requires a functional change, do not implement it silently. Document the issue and propose the smallest safe alternative.

## 3. PHASE 0 — COMPLETE REPOSITORY AUDIT

Do not start modifying the interface immediately.

First, inspect the entire project.

Identify:

- Framework and frontend architecture.
- Routing and page structure.
- Global stylesheets.
- CSS variables and design tokens.
- Typography definitions.
- Shared components.
- Page-specific components.
- Layout components.
- Navigation and menus.
- Buttons and interactive controls.
- Cards and content containers.
- Forms and inputs.
- Dialogs, drawers and overlays.
- Chessboard and chess-specific controls.
- Icons and icon libraries.
- Responsive breakpoints.
- Theme management.
- Accessibility implementation.

Build a complete inventory of all existing user-facing interfaces.

Include:

1. Homepage.
2. Play interfaces.
3. Computer games.
4. Puzzle interfaces.
5. Puzzle of the day.
6. Puzzle training modes.
7. Chang Sprint.
8. Coordinates training.
9. Endgame training.
10. Game analysis.
11. Board editor.
12. Games with friends.
13. Game by link.
14. User progression and statistics.
15. Badges and achievements.
16. Game history and PGN import.
17. Account and authentication.
18. Main navigation and contextual navigation.
19. Settings and preferences.
20. Accessibility settings.
21. Modals, confirmations and notifications.
22. Educational pages.
23. Openings.
24. Opening variations.
25. Rules and learning pages.
26. Glossary.
27. Endgames.
28. Opening traps.
29. Tactics examples.
30. Footer, legal pages and secondary navigation.

This inventory must be based on actual routes and components discovered in the repository, not assumptions.

For every interface, identify:

- Existing layout.
- Main content.
- Secondary content.
- Interactive elements.
- Shared components.
- Visual inconsistencies.
- Responsive issues.
- Potential functional regressions.

Also identify duplicated components that should share a common implementation.

Deliver an audit report before proceeding.

## 4. PHASE 1 — DESIGN DIRECTION

Establish a coherent visual direction for chang64.

The existing brand identity must remain recognisable.

The goal is a subtle but meaningful modernization.

### Desired visual personality

- Modern.
- Minimalist.
- Editorial.
- Calm.
- Precise.
- Distinctive.
- Friendly without looking childish.
- Sophisticated without feeling corporate.
- Functional rather than decorative.

The interface must feel intentionally designed, not generated from a generic AI dashboard template.

### Avoid generic AI design patterns

Do not automatically apply:

- Purple or blue gradient backgrounds.
- Decorative gradient text.
- Excessive glassmorphism.
- Excessive rounded cards.
- Unnecessary shadows.
- Repeated floating card layouts.
- Generic SaaS dashboard patterns.
- Arbitrary icon decorations.
- Unnecessary badges.
- Decorative illustrations without a functional purpose.
- Identical three-column layouts everywhere.
- Excessive pills and chips.
- Excessive visual containers.

Do not mistake visual complexity for quality.

### Art direction

Explore a more refined use of:

- Typography.
- Negative space.
- Asymmetric layouts when justified.
- Visual hierarchy.
- Subtle borders.
- Restrained surface variations.
- Consistent alignment.
- Carefully selected accent colours.
- Small, meaningful interaction details.

Preserve the recognisable chang64 identity, including its elephant/chessboard concept and existing brand colours.

Do not introduce a new brand identity or replace the existing logo.

Before implementing the visual direction, establish a small set of explicit design principles and demonstrate how they apply to the existing interface.

## 5. PHASE 2 — BUILD A CONSISTENT DESIGN SYSTEM

Create or consolidate a single source of truth for the visual language.

### 5.1 Typography

Audit all existing fonts, font weights, sizes, line heights and letter spacing.

Define a consistent typographic scale.

Include:

- Display headings.
- H1.
- H2.
- H3.
- H4.
- Body.
- Body small.
- Labels.
- Captions.
- Metadata.
- Numeric/statistical typography.
- Chess notation.

Rules:

- Same semantic heading level = same typographic treatment.
- Consistent line heights.
- Consistent font weights.
- Consistent paragraph spacing.
- Appropriate reading widths.
- No arbitrary font-size changes.
- Ensure good legibility on mobile.
- Preserve appropriate differentiation for chess notation and numerical data.

Use semantic HTML headings correctly.

### 5.2 Spacing system

Audit all margins, padding and gaps.

Establish a consistent spacing scale based on a logical progression.

Avoid arbitrary values when an existing design token can be reused.

Ensure consistent relationships between:

- Page sections.
- Section headings.
- Content groups.
- Cards.
- Form fields.
- Buttons.
- Descriptions.
- Supporting text.

Do not force identical spacing where the content hierarchy requires a different rhythm.

### 5.3 Colours

Audit all existing colour definitions.

Consolidate them into semantic tokens.

Include:

- Primary.
- Secondary.
- Accent.
- Background.
- Surface.
- Elevated surface.
- Border.
- Muted text.
- Primary text.
- Success.
- Warning.
- Error.
- Focus.
- Disabled.

Check all existing themes and board colour combinations.

Do not introduce new colours without a clear design reason.

### 5.4 Buttons

Create a consistent button system.

Audit every button throughout the application.

Define:

- Primary.
- Secondary.
- Tertiary / ghost.
- Destructive.
- Icon-only.
- Toggle.
- Segmented controls.

Standardise:

- Height.
- Padding.
- Border radius.
- Font size.
- Font weight.
- Icon size.
- Icon spacing.
- Alignment.
- Focus state.
- Hover state.
- Active state.
- Disabled state.
- Loading state.

Buttons serving the same semantic purpose must look and behave consistently.

However, preserve the specific interaction requirements of chess controls.

Do not turn every interactive element into a conventional button.

Verify that every button performs the action indicated by its label.

Never change an action simply to make the interface look more consistent.

### 5.5 Cards and containers

This is a major priority.

Audit every card, panel, container and nested container.

Establish clear rules defining when to use:

- A standalone section.
- A bordered panel.
- A surface container.
- A card.
- A nested component.
- A simple divider.
- An unboxed content group.

Avoid unnecessary nested containers.

If a card contains several other cards, determine whether this nesting has a genuine functional or informational purpose.

If not, simplify the hierarchy.

Do not blindly remove useful grouping.

Components with equivalent semantic roles must use equivalent visual treatments.

Do not add a card background, border or shadow to every content block.

Use visual separation intentionally.

### 5.6 Inputs and forms

Harmonise:

- Text inputs.
- Selects.
- Checkboxes.
- Radio buttons.
- Switches.
- Search fields.
- Textareas.
- Form labels.
- Help text.
- Validation messages.

Ensure consistent heights, borders, spacing, typography and states.

Preserve all existing form validation and behaviour.

### 5.7 Icons

Audit the existing icon system.

Use consistent icon families, stroke weights, dimensions and alignment.

Avoid mixing unrelated icon styles.

Do not introduce icons merely to decorate existing text.

Ensure icon-only actions remain accessible and have appropriate accessible names.

## 6. PHASE 3 — INFORMATION ARCHITECTURE AND UI/UX

Review the placement and hierarchy of all content.

The objective is to make each interface easier to understand without changing its functionality.

### Navigation

Audit every navigation system.

Ensure:

- Consistent positioning.
- Consistent labels.
- Consistent hierarchy.
- Consistent active states.
- Consistent icon usage.
- Consistent interaction patterns.
- Predictable opening and closing behaviour.
- Clear separation between global navigation and contextual actions.
- Coherent desktop and mobile behaviour.

Do not create a new navigation architecture unless the existing one genuinely requires structural correction.

### Content hierarchy

For every page, determine:

1. What is the primary purpose?
2. What is the main action?
3. What information must be immediately visible?
4. What information is secondary?
5. What can be visually de-emphasised?
6. Which elements belong together?
7. Which elements should be separated?

Reposition existing blocks where necessary.

Ensure that content appears in a logical order.

Avoid visual competition between elements of equal importance.

### Homepage

Give particular attention to the homepage.

Review the relationship between:

- Hero and primary actions.
- Play.
- Solve.
- Analyse.
- Invite.
- Explore.
- Progress.
- Game history.
- Training modes.
- Educational content.

Make the hierarchy immediately understandable to a beginner.

Keep advanced functionality accessible without allowing it to dominate the initial experience.

Do not remove or add homepage functionality.

### Game interfaces

Give special attention to the chess experience.

The board must remain the visual centre of attention.

Ensure that:

- Controls are logically grouped.
- Scoresheets are clearly separated from game actions.
- Settings are easy to find.
- Status information is easy to understand.
- The evaluation and analysis interfaces remain readable.
- Board-related controls have consistent positioning.
- Desktop and mobile layouts remain appropriate.

Never compromise the usability of the chessboard for visual consistency.

### Editorial pages

Harmonise the visual structure of:

- Openings.
- Opening variations.
- Rules.
- Glossary.
- Endgames.
- Opening traps.
- Tactics examples.

Establish consistent rules for:

- Page widths.
- Article headings.
- Introductory text.
- Diagrams.
- Explanatory blocks.
- Examples.
- Navigation.
- Related content.
- Footer.

The editorial pages must feel like part of the same product.

## 7. PHASE 4 — SYSTEMATIC PAGE-BY-PAGE IMPLEMENTATION

Once the design system and structural recommendations are validated, implement them progressively.

Recommended order:

1. Global tokens and shared styles.
2. Navigation and menus.
3. Homepage.
4. Play and computer interfaces.
5. Puzzle interfaces.
6. Training modes.
7. Analysis and board editor.
8. Progress and statistics.
9. Social interfaces.
10. Educational and editorial pages.
11. Settings and account interfaces.
12. Modals, notifications and secondary components.
13. Footer and legal pages.

Prioritise shared components.

When a shared component changes, inspect every page using it.

Avoid creating page-specific exceptions unless there is a genuine functional reason.

Do not introduce inconsistent local overrides to fix a problem that should be resolved at component level.

## 8. PHASE 5 — RESPONSIVE AND ACCESSIBILITY

Test the complete application across:

- Small mobile screens.
- Standard mobile screens.
- Large mobile screens.
- Tablets.
- Standard desktop.
- Wide desktop.

Review:

- Overflow.
- Spacing.
- Alignment.
- Typography.
- Navigation.
- Board sizing.
- Button dimensions.
- Modals.
- Forms.
- Content density.
- Touch targets.

Accessibility must not regress.

Check:

- Keyboard navigation.
- Visible focus.
- Screen reader labels.
- Semantic heading hierarchy.
- Colour contrast.
- Reduced motion.
- Form labelling.
- Accessible dialog behaviour.
- Accessible feedback and status announcements.

Preserve all existing accessibility features.

## 9. PHASE 6 — FUNCTIONAL AND VISUAL QA

Do not consider the work finished when the CSS looks correct.

Test every existing interaction.

Create a checklist covering:

- Every navigation item.
- Every button.
- Every menu.
- Every modal.
- Every form.
- Every toggle.
- Every tab.
- Every game control.
- Every puzzle control.
- Every import action.
- Every analysis action.
- Every account-related action.
- Every preference.
- Every responsive navigation state.

Check the complete interaction lifecycle:

- Default.
- Hover.
- Focus.
- Active.
- Disabled.
- Loading.
- Success.
- Error.
- Empty.
- Completed.

Where browser automation already exists, use it.

If Playwright or an equivalent test framework is already installed, reuse it rather than introducing another testing stack.

Take screenshots before and after the changes at consistent viewport sizes.

Compare them systematically.

Check for:

- Visual regressions.
- Misaligned elements.
- Unexpected wrapping.
- Overflow.
- Inconsistent component dimensions.
- Broken board layouts.
- Missing content.
- Incorrect stacking.
- Z-index issues.
- Unexpected scroll behaviour.

Run the existing automated tests, linting, type checking and production build.

Do not claim that a test passed unless it was actually executed.

## 10. EXECUTION RULES

Work incrementally.

Do not modify the entire application in one massive operation.

For each phase:

1. Inspect.
2. Document findings.
3. Identify affected components.
4. Define the intended correction.
5. Implement.
6. Test.
7. Compare.
8. Report.

Keep changes logically grouped.

Use the existing Git workflow.

Do not overwrite unrelated user work.

Do not perform destructive operations.

If the repository contains uncommitted changes, inspect and preserve them.

If a decision could affect existing functionality, stop and explain the risk before proceeding.

Do not silently expand the project scope.

## 11. FINAL DELIVERABLE

At the end, provide a complete report containing:

### Design system
- Tokens created or consolidated.
- Typography rules.
- Button system.
- Card and container rules.
- Spacing system.
- Colour system.
- Icon rules.

### UI/UX
- Pages reviewed.
- Structural corrections.
- Navigation harmonisation.
- Component consistency improvements.
- Responsive corrections.

### Technical
- Files changed.
- Shared components modified.
- Dependencies added, if any.
- Build and test results.
- Known limitations.

### Quality assurance
- Interactions tested.
- Viewports tested.
- Accessibility checks.
- Visual comparisons.
- Remaining inconsistencies.
- Potential regressions.

Provide a list of any issues that could not be resolved without changing functionality.

## 12. DEFINITION OF DONE

The project is complete only when:

- The entire application follows one coherent visual language.
- Equivalent components look and behave consistently.
- Buttons have consistent dimensions and styles.
- Menus follow predictable patterns.
- Typography is coherent across all pages.
- Cards and containers follow explicit nesting rules.
- Content hierarchy is clear.
- Every existing block is appropriately positioned.
- Mobile and desktop interfaces are coherent.
- Existing features continue to work.
- No new features have been introduced.
- Accessibility has not regressed.
- No significant visual or functional regressions remain.

The final result should feel like a mature, carefully art-directed chess product.

It must not look like a generic AI-generated website.

QUALITY OVER SPEED.

Do not rush. Understand the product before changing it.
