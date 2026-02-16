# FanHouse MVP

A vertical slice of an OnlyFans-class, web-only NSFW creator platform.

## Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **TailwindCSS**
- **shadcn/ui** components

### Backend
- **Node.js** with Express
- **TypeScript**
- **PostgreSQL** with Prisma ORM
- **Ably** for real-time updates

### Identity & Payments (Mocked)
- **Persona** - Creator verification (simulated)
- **CCBill** - Payment processing (simulated)

## Features

### Authentication & Roles
- Fan, Creator, and Admin roles
- JWT-based authentication
- Role-based access control

### Creator Onboarding
- Creator application flow
- Verification status: `PENDING` → `APPROVED`/`REJECTED`
- Only approved creators can monetize

### Content & Gating
- Public, Subscriber-only, and PPV posts
- Media uploads (images/videos)
- Access enforcement at API level

### Real-time Features
- New post notifications
- Admin action updates
- Unlock confirmations

### Admin Panel (`/admin`)
- View all users and creators
- Approve/reject creator applications
- Enable/disable creators and posts
- View transaction ledger

### Ledger System
- Append-only transaction entries
- No direct balance updates
- Complete audit trail

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- npm or yarn

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
# Create .env file with:
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/fanhouse
# JWT_SECRET=your-secret-key
# ABLY_API_KEY=your-ably-key (optional)

# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Create Admin User

After starting the backend, you can create an admin user by directly inserting into the database:

```sql
INSERT INTO "User" (id, email, password, role, "createdAt")
VALUES (
  gen_random_uuid(),
  'admin@fanhouse.com',
  '$2b$10$your-hashed-password', -- Use bcrypt to hash
  'ADMIN',
  NOW()
);
```

Or update an existing user's role:
```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your@email.com';
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `GET /api/auth/ably-token` - Get Ably token for real-time

### Creator
- `POST /api/creator/apply` - Apply to become creator
- `GET /api/creator/status` - Get verification status
- `GET /api/creator/profile` - Get own profile
- `PUT /api/creator/profile` - Update profile
- `GET /api/creator/:id` - Get creator by ID
- `GET /api/creator` - List all approved creators

### Posts
- `POST /api/posts` - Create post (multipart/form-data)
- `GET /api/posts` - Get all posts (with access control)
- `GET /api/posts/:id` - Get single post
- `GET /api/posts/creator/:creatorId` - Get creator's posts

### Payments
- `POST /api/payment/subscribe` - Subscribe to creator
- `POST /api/payment/ppv/unlock` - Unlock PPV content
- `GET /api/payment/subscription/:creatorId` - Check subscription
- `GET /api/payment/subscriptions` - Get all subscriptions
- `GET /api/payment/transactions` - Get transaction history

### Admin
- `GET /api/admin/users` - List all users
- `GET /api/admin/creators` - List all creators
- `GET /api/admin/posts` - List all posts
- `GET /api/admin/transactions` - Get ledger entries
- `GET /api/admin/stats` - Get dashboard stats
- `POST /api/admin/creators/:userId/approve` - Approve creator
- `POST /api/admin/creators/:userId/reject` - Reject creator
- `POST /api/admin/creators/:userId/disable` - Disable creator
- `POST /api/admin/posts/:postId/disable` - Disable post

## Architecture Notes

### Ledger System
The payment system uses an append-only ledger pattern:
- Every transaction creates a new `LedgerEntry`
- Entries are never modified or deleted
- Balances are calculated by summing entries
- This mirrors real-world payout/accounting logic

### Access Control
Content access is enforced at the API level:
- Public posts: Everyone can view
- Subscriber posts: Only subscribed fans + creator
- PPV posts: Only fans who unlocked + creator

### Real-time Updates
Ably channels:
- `posts` - New post notifications
- `admin` - Admin action updates
- `user:{userId}` - User-specific notifications
- `creator:{creatorId}` - Creator-specific events

## Demo Flow

1. Register as a **Fan** at `/register`
2. Browse creators at `/discover`
3. Subscribe or unlock PPV content
4. Register as a **Creator** at `/register?role=CREATOR`
5. Complete verification (use demo buttons)
6. Create posts with different access levels
7. Create an **Admin** user and manage at `/admin`


Summary

In this video, I demonstrate how to create a creator account and manage user subscriptions through the admin panel. I walk through the process of accepting a creator account, creating multiple posts, and setting up a fan account to subscribe to those posts. I also highlight the real-time notifications that fans receive and show how transactions are tracked in the admin tab. I encourage viewers to follow along and explore the functionalities I’ve outlined. Please let me know if you have any questions or need further clarification on any steps!

Demonstrating Creator and Fan Account Features in the App 🎥
https://www.loom.com/share/cbe5857a1fe34fa0bafe56320d0bc4e7?t=293

