# TripTrack

TripTrack is an Express 4 REST API with a minimal React client. Tours can be browsed by anyone. Travellers can review tours, guides can edit tours, and admins can manage tours and user roles.

## Local setup

1. Install a current Node.js LTS release. The client uses Vite 7 and needs Node 20.19+ or 22.12+ on supported release lines.
2. In MongoDB Atlas, create a cluster and a database user with read/write access to the TripTrack development database. Add your development machine to the IP access list and copy the connection string. Include the database name, for example `triptrack`.
3. In PowerShell, run:

   ```powershell
   cd server
   npm ci
   Copy-Item .env.example .env
   ```

   Set `MONGO_URI` to your Atlas connection string. Generate two distinct random secrets by running the following command twice. Put one value in `JWT_ACCESS_SECRET` and the other in `JWT_REFRESH_SECRET`.

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. From `server/`, seed the development database and start the API.

   ```powershell
   npm run seed:import
   npm run dev
   ```

5. In another terminal, from the project root, start the client.

   ```powershell
   cd client
   npm ci
   Copy-Item .env.example .env
   npm run dev
   ```

Open `http://localhost:5173`. The configured API base is `http://localhost:5000/api/v1`. Use `localhost` consistently so the browser sends the refresh cookie. For production, serve the frontend and API on the same site over HTTPS so the Secure, SameSite=Lax cookie can be sent with credentialed requests.

The import adds one admin, two guides, three travellers, eight tours, and twelve reviews. It prints the fixture credentials. Use `admin@triptrack.example` or `user1@triptrack.example` with the public development password `TripTrackDemo2026!`. The fixture IDs make repeat imports skip existing rows. `npm run seed:delete` deletes seeded users and tours and reviews attached to them. Run these commands against a development database. `npm start` starts the server directly, and `npm run build` in `client/` produces a static build.

## API

All paths start with `/api/v1`. Ordinary successes use `{ status: 'success', data }`, with 201 for creates and an empty 204 for deletes and logout. Health returns system fields at the top level. Client errors use `{ status: 'fail', message }` and server errors use `{ status: 'error', message }`. Development errors also include a stack. Send access tokens in the `Authorization: Bearer <token>` header.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/auth/register` | Public, rate-limited |
| POST | `/auth/login` | Public, rate-limited |
| POST | `/auth/refresh` | Refresh cookie |
| POST | `/auth/logout` | Signed in |
| GET | `/auth/me` | Signed in |
| GET | `/tours` | Public |
| GET | `/tours/top-rated` | Public |
| GET | `/tours/stats` | Admin |
| GET | `/tours/:id` | Public |
| POST | `/tours` | Admin |
| PATCH | `/tours/:id` | Admin or guide |
| DELETE | `/tours/:id` | Admin |
| GET | `/tours/:tourId/reviews` | Public |
| POST | `/tours/:tourId/reviews` | Traveller (`user`) |
| PATCH | `/reviews/:id` | Author or admin |
| DELETE | `/reviews/:id` | Author or admin |
| GET | `/users` | Admin |
| PATCH | `/users/:id/role` | Admin |

Example tour query: `/tours?difficulty=easy&price[lte]=5000&sort=-price&fields=name,price&page=1&limit=6`. List responses include `tours`, `page`, `limit`, and `total`.

Import [the Postman collection](postman/TripTrack.postman_collection.json). Run it in order against a seeded database with the cookie jar enabled. `baseUrl` defaults to the local API and can be overridden with a Postman environment variable. The collection saves IDs and bearer tokens between requests and checks status codes. It removes the test tour and review, and retains the registered test account.

For the core HTTP comparison, run `node scripts/raw-http-demo.js` and request `http://localhost:5050/`. Event listeners append registration, login, and review records to `logs/events.log`.

## Why MongoDB?

A tour fits naturally in a document with the itinerary text, dates, pricing, and guide IDs. Users and reviews have independent lifecycles, so reviews store their tour and author IDs in a separate collection. This keeps the tour document from growing with every review. Mongoose adds validation, typed references, hooks, and population. MongoDB handles uniqueness, filtering, and aggregation near the data.

## Syllabus coverage

| Unit | Topic | Implementation |
| --- | --- | --- |
| 1 | HTTP and REST | Versioned routes, correct verbs and status codes, raw HTTP demo |
| 1 | Node and npm | CommonJS modules, start/dev/seed scripts, dependencies vs development dependencies |
| 1 | Core modules | `fs`, `path`, and `events` in the logger, `os` in health, `http` in the demo, `crypto` in refresh tokens |
| 1 | Process and CLI | `process.argv` and exit codes in seed, shutdown handlers in `server.js` |
| 1 | Testing and debugging | Postman assertions, development stacks, Morgan request logging |
| 2 | MVC and CRUD | Express routers call controllers, controllers call Mongoose models |
| 2 | Request and response | Params, queries, bodies, cookies, response status, JSON, cookie setters and clearing |
| 2 | Middleware and errors | `requestTime`, `protect` then `restrictTo`, `AppError`, `catchAsync`, 404, global error mapping |
| 2 | Nested routing | `mergeParams` makes `tourId` available in the review router |
| 3 | Atlas and NoSQL | `config/db.js` connects using `MONGO_URI` |
| 3 | Queries | `APIFeatures` builds filters, sorting, projections and pagination |
| 3 | Aggregation and indexes | Tour stats use match/group/sort. Tour price/rating, unique slug, and unique tour/user indexes support lookups and constraints. |
| 3 | Relationships | Review references its parent tour and user. Tour stores guide IDs, populates guides, and resolves reviews through virtual populate. |
| 3 | Schemas and validation | Required, enum, bounds, lengths, email regex, discount validator, virtuals, hooks, instance methods and review rating static. Query updates use `runValidators`. |
| 4 | Environment and hardening | Fail-fast dotenv config, Helmet, JSON size limit, credentialed CORS, and auth request limits |
| 4 | Authentication | Register/login/me/logout, bcrypt cost 12, hidden password and hash fields |
| 4 | Authorization | Current database role, review ownership, and React route guards |
| 4 | JWT and sessions | 15-minute access JWT, 7-day refresh cookie, atomic rotation, reuse detection, and logout |
| 4 | Full-stack and events | Axios sends credentials and retries expired requests. EventEmitter records three domain events. |

## Viva walkthrough

### DELETE /tours/:id as admin

1. Axios attaches the access token. Express applies shared middleware before passing the request to the tour router.
2. The route invokes `protect`. It verifies the token signature and expiry, then loads the user and checks the password-change timestamp.
3. `restrictTo('admin')` checks the current role on `req.user`. A different role gives 403. A missing or invalid token gives 401.
4. The controller passes `req.params.id` to Mongoose. A malformed ID maps to 400 and a valid ID with no matching tour returns 404.
5. It deletes the tour, removes reviews referring to it, and ends the response with 204. `catchAsync` forwards database errors to the global error handler.

### Login → expiry → refresh → retry

1. Login finds the account by normalized email and explicitly selects its password hash. `correctPassword` compares the submitted password with bcrypt.
2. The API signs a 15-minute access token and a 7-day refresh token, hashes the refresh token with SHA-256, and stores the hash. The JSON carries the access token and safe user fields. The httpOnly cookie carries the refresh token.
3. React stores the access token in memory. The axios request interceptor attaches it as a bearer token. On page reload the app silently calls refresh to restore the memory state.
4. Once the access token expires, a protected request returns 401. The response interceptor shares a single refresh promise among concurrent failures. The browser sends the refresh cookie with that request.
5. The server verifies the refresh JWT, hashes it, and atomically replaces the matching stored hash with a new one. A unique JWT ID keeps the replacement distinct. It issues a new cookie and access token. If a valid JWT no longer matches, the API clears the stored hash and responds with 401.
6. The client updates its in-memory session and retries the original request once. A failed refresh clears the session and redirects to sign-in. Logout removes the stored refresh hash and clears the cookie. Access tokens already issued expire on their normal schedule. The account has one refresh slot, shared across its logins.

## Build phases

1. **Setup** wires environment validation, MongoDB startup, shared middleware, health and error responses.
2. **Models and tours** model users, reviews and tours, then implement filtering, CRUD and aggregation.
3. **Authentication** hashes passwords, issues access tokens and checks the current database role.
4. **Refresh** adds the cookie, hashed storage, atomic rotation, reuse handling and logout.
5. **Reviews and users** add nested routes, ownership, automatic rating recomputation and role administration.
6. **Extras** add event logging, seed commands, raw HTTP, rate limiting and the Postman collection.
7. **Optional AI** was skipped.
8. **React** adds the tour, auth and admin pages, with credentialed axios requests and session restoration.
9. **Final documentation** provides setup, syllabus mapping, endpoint references and request walkthroughs.
