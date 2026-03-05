- [x] Verify that the copilot-instructions.md file in the .github directory is created.
- [x] Clarify Project Requirements
- [x] Scaffold the Project
- [x] Customize the Project
- [ ] Install Required Extensions
- [x] Compile the Project
- [ ] Create and Run Task
- [ ] Launch the Project
- [ ] Ensure Documentation is Complete

## Project: Courteligence

A racquet sports facility intelligence platform built with Next.js, TypeScript, PostgreSQL, and Prisma.

### Completed Steps

1. **Project Requirements**: User provided detailed specifications for a data system supporting:
   - Player imports
   - Multiple booking types (leagues, lessons, tournaments, memberships, court rentals)
   - Revenue modeling
   - Repeat behavior tracking
   - Player segmentation

2. **Project Scaffold**: 
   - Initialized Next.js 15 with TypeScript, Tailwind CSS, App Router, ESLint
   - Configured all required tools: Prisma, Zod, PostgreSQL

3. **Customization**:
   - Created Prisma schema with User, Club, Player, Booking, DataSnapshot, ImportJob, RawRow models
   - Implemented Zod validation schemas
   - Created API routes for clubs CRUD (GET, POST, PUT, DELETE)
   - Created clubs page UI
   - Set up home page with feature overview
   - Created sample CSV data for testing

### Directory Structure

```
Courteligence/
├── app/
│   ├── api/
│   │   ├── clubs/route.ts (CRUD endpoints)
│   │   └── clubs/[id]/route.ts (Individual club endpoints)
│   ├── clubs/
│   │   └── page.tsx (Club list page)
│   ├── layout.tsx (Root layout)
│   ├── page.tsx (Home page)
│   └── globals.css (Tailwind styles)
├── lib/
│   ├── prisma.ts (Prisma client singleton)
│   └── schemas.ts (Zod validation schemas)
├── prisma/
│   └── schema.prisma (Database schema)
├── samples/
│   ├── sample_players.csv
│   └── sample_bookings.csv
├── .eslintrc.json
├── .env.example
├── .gitignore
├── next.config.js
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

### Next Steps

1. Database setup and migrations
2. Build remaining API routes (players, bookings, imports)
3. Implement normalization engine
4. Implement metrics engine
5. Create dashboard and analytics pages
6. Add unit tests
7. Deploy configuration

### Tech Stack Summary

- Framework: Next.js 15 with App Router
- Language: TypeScript
- Database: PostgreSQL with Prisma ORM
- Validation: Zod
- Styling: Tailwind CSS
- Package Manager: npm

### For Local Development

```bash
# Set up environment
cp .env.example .env.local
# Edit .env.local with your PostgreSQL connection string

# Install dependencies
npm install

# Initialize database
npx prisma migrate dev --name init

# Start development server
npm run dev
```

See README.md for complete documentation.
