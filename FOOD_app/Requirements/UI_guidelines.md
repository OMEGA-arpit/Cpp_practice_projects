### UI Aesthetic & Anti-AI Design Rules (STRICTLY ENFORCED)

Act as a Lead Product Designer at a top consumer health company (inspired by **Apple Health**, **MacroFactor**, and **Cronometer**). The UI must look like a real, human-crafted, high-trust consumer fitness product—**never** like a generic AI-generated SaaS template.

#### 1. Negative Prompts — Strictly Forbidden UI Patterns
- **NO "AI Purple / Neon Cyberpunk" Palettes:** Never use purple, violet, indigo (`indigo-*`, `purple-*`, `violet-*`), fuchsia, or neon cyan accents. Never use dark-mode neon gradients (`bg-gradient-to-r from-purple-500 to-indigo-600`).
- **NO Generic SaaS Glassmorphism or Heavy Shadows:** Avoid `backdrop-blur` glass cards, glowing borders, `shadow-xl`, `shadow-2xl`, or floating multi-colored orbs.
- **NO AI Cliché Copy & Decorations:** Never use sparkle icons (`✨`), generic "AI-powered" buzzwords, robotic placeholder text, or excessive emojis in headers and buttons.
- **NO Cramped, Over-Boxed Layouts:** Do not put borders + shadows + icons inside icons on every single element. Let whitespace and typography create hierarchy.

#### 2. Positive Design System — Build Like a Native Health App
- **Light, Crisp Surface Hierarchy (Warm Alabaster & Pure White):**
  - App background: Warm off-white / alabaster (`#F7F7F5` or `bg-stone-50` / `bg-neutral-50`).
  - Card surfaces: Pure crisp white (`#FFFFFF`) with a subtle 1px hairline border (`border-neutral-200/80`) and minimal elevation (`shadow-[0_1px_2px_rgba(0,0,0,0.03)]`).
- **Grounded, High-Trust Color Palette:**
  - **Primary Brand & Action Color:** Deep Forest/Emerald Green (`#15803D` / `emerald-700`) or Crisp Obsidian/Charcoal (`#18181B` / `zinc-900`) for primary CTA buttons (`bg-zinc-900 text-white hover:bg-zinc-800`).
  - **Semantic Macro Colors (Muted & Distinct):**
    - Calories Ring: Deep Emerald (`#10B981` / `emerald-500`) shifting to Warm Terracotta/Coral (`#E11D48` / `rose-600`) only when over budget.
    - Protein: Slate Blue (`#2563EB` / `blue-600`)
    - Carbs: Warm Amber/Ochre (`#D97706` / `amber-600`)
    - Fat: Terracotta / Burnt Orange (`#EA580C` / `orange-600`)
    - Water: Sky Teal (`#0284C7` / `sky-600`)
- **Typography & Numbers (Crucial for Trackers):**
  - Use **`tabular-nums`** (`font-variant-numeric: tabular-nums`) on **all** calorie counts, macro grams, weights, and percentages so numbers align cleanly and never jitter when values change.
  - Use tight tracking (`tracking-tight`) on large display numbers (e.g., Remaining Calories `1,840`) paired with small, uppercase, muted micro-labels (`text-[11px] font-medium uppercase tracking-wider text-neutral-500`).
- **Tactile Mobile Interactions:**
  - Use subtle active press feedback (`active:scale-[0.98] transition-transform`) on tappable cards and quick-add buttons.
  - Keep bottom navigation clean: white bar (`bg-white/95 border-t border-neutral-200`), thin `1.75px` stroke Lucide icons, and crisp active labels without glowing pills.
